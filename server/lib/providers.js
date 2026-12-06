// Adapters: each takes a normalised request and returns
// { content, finishReason, usage: { promptTokens, completionTokens, totalTokens } }
import { httpError } from './errors.js';
import { PROVIDERS } from '../../shared/catalog.js';

async function postJSON(url, headers, body, timeoutMs) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(Math.max(1000, timeoutMs)),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw httpError(504, 'Provider timed out');
    throw httpError(502, `Network error: ${err.message}`);
  }
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const msg = json?.error?.message || json?.message || json?.error || text.slice(0, 300) || res.statusText;
    throw httpError(res.status, typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  return json;
}

const textOf = (content) =>
  Array.isArray(content) ? content.map((p) => (typeof p === 'string' ? p : p?.text || '')).join('') : String(content ?? '');

function splitSystem(messages) {
  const system = messages.filter((m) => m.role === 'system').map((m) => textOf(m.content)).join('\n\n');
  const rest = messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role, content: textOf(m.content) }));
  return { system, rest };
}

async function openaiCompatible(baseUrl, { apiKey, model, messages, temperature, maxTokens, timeoutMs }, isOpenAI) {
  const body = { model, messages: messages.map((m) => ({ role: m.role, content: textOf(m.content) })) };
  // Reasoning models (gpt-5*, o-series) only accept the default temperature.
  const reasoning = isOpenAI && /^(gpt-5|o\d)/i.test(model);
  if (temperature !== undefined && !reasoning) body.temperature = temperature;
  if (isOpenAI) body.max_completion_tokens = maxTokens;
  else body.max_tokens = maxTokens;
  const json = await postJSON(`${baseUrl}/chat/completions`, { Authorization: `Bearer ${apiKey}` }, body, timeoutMs);
  const choice = json.choices?.[0];
  return {
    content: choice?.message?.content ?? '',
    finishReason: choice?.finish_reason || 'stop',
    usage: {
      promptTokens: json.usage?.prompt_tokens || 0,
      completionTokens: json.usage?.completion_tokens || 0,
      totalTokens: json.usage?.total_tokens || 0,
    },
  };
}

async function anthropic({ apiKey, model, messages, temperature, maxTokens, timeoutMs }) {
  const { system, rest } = splitSystem(messages);
  const body = { model, max_tokens: maxTokens, messages: rest };
  if (system) body.system = system;
  if (temperature !== undefined) body.temperature = Math.min(temperature, 1); // Claude range is 0–1
  const json = await postJSON(
    'https://api.anthropic.com/v1/messages',
    { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body,
    timeoutMs
  );
  const input = json.usage?.input_tokens || 0;
  const output = json.usage?.output_tokens || 0;
  return {
    content: (json.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''),
    finishReason: json.stop_reason === 'max_tokens' ? 'length' : 'stop',
    usage: { promptTokens: input, completionTokens: output, totalTokens: input + output },
  };
}

async function gemini({ apiKey, model, messages, temperature, maxTokens, timeoutMs }) {
  const { system, rest } = splitSystem(messages);
  const body = {
    contents: rest.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: maxTokens },
  };
  if (temperature !== undefined) body.generationConfig.temperature = temperature;
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const json = await postJSON(url, { 'x-goog-api-key': apiKey }, body, timeoutMs);
  const cand = json.candidates?.[0];
  const u = json.usageMetadata || {};
  return {
    content: (cand?.content?.parts || []).map((p) => p.text || '').join(''),
    finishReason: cand?.finishReason === 'MAX_TOKENS' ? 'length' : 'stop',
    usage: {
      promptTokens: u.promptTokenCount || 0,
      completionTokens: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0),
      totalTokens: u.totalTokenCount || 0,
    },
  };
}

const ADAPTERS = {
  openai: (req) => openaiCompatible('https://api.openai.com/v1', req, true),
  deepseek: (req) => openaiCompatible('https://api.deepseek.com', req, false),
  anthropic,
  gemini,
};

export function callProvider(provider, req) {
  const adapter = ADAPTERS[provider];
  if (!adapter) throw httpError(400, `Unknown provider: ${provider}`);
  return adapter(req);
}

/** Cheapest possible request to check that a key works. */
export async function testProviderKey(provider, apiKey) {
  const started = Date.now();
  await callProvider(provider, {
    apiKey,
    model: PROVIDERS[provider].defaultModel,
    messages: [{ role: 'user', content: 'Reply with: ok' }],
    maxTokens: 16,
    timeoutMs: 8000,
  });
  return Date.now() - started;
}
