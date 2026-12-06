import { Router } from 'express';
import { PROVIDERS } from '../../shared/catalog.js';
import { requireUser } from '../middleware/auth.js';
import { encrypt } from '../lib/crypto.js';
import { testProviderKey } from '../lib/providers.js';
import { httpError } from '../lib/errors.js';

const router = Router();
router.use(requireUser);

function providerParam(req) {
  const provider = req.params.provider;
  if (!PROVIDERS[provider]) throw httpError(404, `Unknown provider "${provider}".`, 'unknown_provider');
  return provider;
}

async function runTest(user, provider, apiKey) {
  const entry = user.providerKeys.find((k) => k.provider === provider);
  try {
    const latencyMs = await testProviderKey(provider, apiKey);
    Object.assign(entry, { status: 'ok', lastError: undefined, testedAt: new Date() });
    return { ok: true, latencyMs, message: `${PROVIDERS[provider].name} key works (${latencyMs} ms).` };
  } catch (err) {
    Object.assign(entry, { status: 'error', lastError: err.message.slice(0, 300), testedAt: new Date() });
    return { ok: false, message: err.message };
  }
}

router.get('/', (req, res) => res.json({ providers: req.user.toPublic().providers }));

router.put('/:provider', async (req, res) => {
  const provider = providerParam(req);
  const apiKey = String(req.body?.apiKey || '').trim();
  if (apiKey.length < 10 || apiKey.length > 400 || /\s/.test(apiKey)) {
    throw httpError(400, 'That does not look like a valid API key.', 'invalid_key');
  }
  const data = { provider, encryptedKey: encrypt(apiKey), last4: apiKey.slice(-4), status: 'untested', lastError: undefined };
  const existing = req.user.providerKeys.find((k) => k.provider === provider);
  if (existing) Object.assign(existing, data);
  else req.user.providerKeys.push(data);

  const test = req.body?.test === false ? null : await runTest(req.user, provider, apiKey);
  await req.user.save();
  res.json({ providers: req.user.toPublic().providers, test });
});

router.post('/:provider/test', async (req, res) => {
  const provider = providerParam(req);
  const apiKey = req.user.getProviderKey(provider);
  if (!apiKey) throw httpError(404, 'No key saved for this provider.', 'not_connected');
  const test = await runTest(req.user, provider, apiKey);
  await req.user.save();
  res.json({ providers: req.user.toPublic().providers, test });
});

router.delete('/:provider', async (req, res) => {
  const provider = providerParam(req);
  req.user.providerKeys = req.user.providerKeys.filter((k) => k.provider !== provider);
  await req.user.save();
  res.json({ providers: req.user.toPublic().providers });
});

export default router;
