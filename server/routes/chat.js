import { Router } from 'express';
import { MODELS, PROVIDERS } from '../../shared/catalog.js';
import { requireApiKey, requireUser } from '../middleware/auth.js';
import { parseChatBody, runChat } from '../lib/gateway.js';

// Public gateway – authenticated with an OmniAPI key (omni_sk_...)
export const v1 = Router();
v1.use(requireApiKey);

v1.get('/models', (req, res) => {
  const connected = new Set(req.user.providerKeys.map((k) => k.provider));
  res.json({
    object: 'list',
    data: [
      { id: 'auto', object: 'model', owned_by: 'omniapi', available: connected.size > 0 },
      ...MODELS.map((m) => ({ id: m.id, object: 'model', owned_by: PROVIDERS[m.provider].name, provider: m.provider, available: connected.has(m.provider) })),
    ],
  });
});

v1.post('/chat/completions', async (req, res) => {
  const request = parseChatBody(req.body, req.user.settings);
  res.json(await runChat({ user: req.user, apiKey: req.apiKey, source: 'api', request }));
});

// Website playground – authenticated with the user's access token
export const playground = Router();
playground.use(requireUser);

playground.post('/chat', async (req, res) => {
  const request = parseChatBody(req.body, req.user.settings);
  res.json(await runChat({ user: req.user, source: 'playground', request }));
});
