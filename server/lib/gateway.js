import crypto from 'node:crypto';
import { PROVIDERS, PROVIDER_IDS, resolveModel } from '../../shared/catalog.js';
import { callProvider } from './providers.js';
import { httpError } from './errors.js';
import UsageLog from '../models/UsageLog.js';
import ApiKey from '../models/ApiKey.js';

const ROLES = new Set(['system', 'user', 'assistant']);

/** Validate an OpenAI-style request body. Also accepts { prompt } as a shortcut. */
export function parseChatBody(body = {}, settings = {}) {
  if (body.stream) throw httpError(400, 'Streaming is not supported yet. Remove "stream": true.', 'stream_unsupported');
  let messages = body.messages;
  if (!messages && typeof body.prompt === 'string') {
    messages = [
      ...(body.system ? [{ role: 'system', content: String(body.system) }] : []),
      { role: 'user', content: body.prompt },
    ];
  }
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 100) {
    throw httpError(400, '"messages" must be a non-empty array (max 100).', 'invalid_messages');
  }
  for (const m of messages) {
    if (!m || !ROLES.has(m.role) || (typeof m.content !== 'string' && !Array.isArray(m.content))) {
      throw httpError(400, 'Each message needs a role (system | user | assistant) and string content.', 'invalid_messages');
    }
  }
  if (!messages.some((m) => m.role === 'user')) throw httpError(400, 'At least one "user" message is required.', 'invalid_messages');

  const temperature = body.temperature === undefined || body.temperature === null ? undefined : Number(body.temperature);
  if (temperature !== undefined && !(temperature >= 0 && temperature <= 2)) {
    throw httpError(400, '"temperature" must be between 0 and 2.', 'invalid_temperature');
  }
  const maxTokens = Number(body.max_tokens ?? body.max_completion_tokens ?? 1024);
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 16384) {
    throw httpError(400, '"max_tokens" must be an integer between 1 and 16384.', 'invalid_max_tokens');
  }
  const fallbackModels = body.fallback_models;
  if (fallbackModels !== undefined && (!Array.isArray(fallbackModels) || fallbackModels.length > 6)) {
    throw httpError(400, '"fallback_models" must be an array of up to 6 model ids.', 'invalid_fallback_models');
  }
  return {
    model: String(body.model || settings.defaultModel || 'auto'),
    messages,
    temperature,
    maxTokens,
    fallback: body.fallback === undefined ? settings.fallbackEnabled !== false : Boolean(body.fallback),
    fallbackModels,
  };
}

/** Ordered list of { provider, model } to try. Pure – unit tested in server/selftest.js */
export function buildChain({ model, fallback, fallbackModels, connected, order }) {
  const ordered = [...new Set([...(order || []), ...PROVIDER_IDS])].filter((p) => PROVIDERS[p]);
  const steps = [];
  const add = (s) => {
    if (s && !steps.some((x) => x.provider === s.provider && x.model === s.model)) steps.push(s);
  };

  if (model === 'auto') {
    ordered.filter((p) => connected.has(p)).forEach((p) => add({ provider: p, model: PROVIDERS[p].defaultModel }));
    return fallback ? steps : steps.slice(0, 1);
  }

  const primary = resolveModel(model);
  if (!primary) {
    throw httpError(400, `Unknown model "${model}". Use a listed model, "auto", or "provider/model-id" (e.g. "openai/gpt-4.1").`, 'unknown_model');
  }
  add(primary);
  if (!fallback) return steps;

  if (fallbackModels?.length) {
    for (const m of fallbackModels) {
      const r = resolveModel(m);
      if (!r) throw httpError(400, `Unknown fallback model "${m}".`, 'unknown_model');
      if (connected.has(r.provider)) add(r);
    }
  } else {
    ordered
      .filter((p) => p !== primary.provider && connected.has(p))
      .forEach((p) => add({ provider: p, model: PROVIDERS[p].defaultModel }));
  }
  return steps;
}

async function logUsage(entry) {
  try {
    await UsageLog.create(entry);
  } catch (err) {
    console.error('usage log failed', err.message);
  }
}

/** Run a chat request through the chain, falling back on any provider error. */
export async function runChat({ user, apiKey = null, source, request }) {
  const started = Date.now();
  const budget = Number(process.env.GATEWAY_TIMEOUT_MS) || 9000;
  const connected = new Set(user.providerKeys.map((k) => k.provider));

  if (connected.size === 0) {
    throw httpError(400, 'No AI providers connected. Add a provider API key on your OmniAPI Profile page.', 'no_providers');
  }
  const chain = buildChain({ ...request, connected, order: user.settings.fallbackOrder });
  if (chain.length === 0) throw httpError(400, 'No connected provider can serve this request.', 'no_providers');

  const attempts = [];
  for (let i = 0; i < chain.length; i++) {
    const step = chain[i];
    const remaining = budget - (Date.now() - started);
    if (i > 0 && remaining < 1500) {
      attempts.push({ ...step, status: 'skipped', error: 'Time budget exhausted' });
      break;
    }
    if (!connected.has(step.provider)) {
      attempts.push({ ...step, status: 'skipped', error: `${PROVIDERS[step.provider].name} is not connected` });
      continue;
    }
    const t0 = Date.now();
    try {
      const out = await callProvider(step.provider, {
        apiKey: user.getProviderKey(step.provider),
        model: step.model,
        messages: request.messages,
        temperature: request.temperature,
        maxTokens: request.maxTokens,
        timeoutMs: remaining,
      });
      attempts.push({ ...step, status: 'success', latencyMs: Date.now() - t0 });
      const latencyMs = Date.now() - started;
      const fallbackUsed = i > 0;
      await Promise.all([
        logUsage({
          userId: user._id,
          apiKeyId: apiKey?._id,
          source,
          requestedModel: request.model,
          provider: step.provider,
          model: step.model,
          status: 'success',
          fallbackUsed,
          attempts,
          promptTokens: out.usage.promptTokens,
          completionTokens: out.usage.completionTokens,
          totalTokens: out.usage.totalTokens,
          latencyMs,
        }),
        apiKey && ApiKey.updateOne({ _id: apiKey._id }, { $set: { lastUsedAt: new Date() }, $inc: { requestCount: 1 } }),
      ]);
      return {
        id: `omni-${crypto.randomBytes(9).toString('base64url')}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: step.model,
        provider: step.provider,
        choices: [{ index: 0, message: { role: 'assistant', content: out.content }, finish_reason: out.finishReason }],
        usage: {
          prompt_tokens: out.usage.promptTokens,
          completion_tokens: out.usage.completionTokens,
          total_tokens: out.usage.totalTokens,
        },
        omni: { requested_model: request.model, fallback_used: fallbackUsed, latency_ms: latencyMs, attempts },
      };
    } catch (err) {
      attempts.push({ ...step, status: 'error', httpStatus: err.status, error: err.message, latencyMs: Date.now() - t0 });
      if (!request.fallback) break;
    }
  }

  const last = attempts.filter((a) => a.status === 'error').at(-1);
  await logUsage({
    userId: user._id,
    apiKeyId: apiKey?._id,
    source,
    requestedModel: request.model,
    provider: last?.provider,
    model: last?.model,
    status: 'error',
    fallbackUsed: attempts.length > 1,
    attempts,
    latencyMs: Date.now() - started,
    error: last?.error || 'No provider succeeded',
  });
  throw httpError(502, `All providers failed. Last error: ${last?.error || 'none available'}`, 'all_providers_failed', { attempts });
}
