import { Router } from 'express';
import { PROVIDER_IDS, resolveModel } from '../../shared/catalog.js';
import { requireUser } from '../middleware/auth.js';
import { httpError } from '../lib/errors.js';

const router = Router();
router.use(requireUser);

router.put('/', async (req, res) => {
  const { fallbackEnabled, fallbackOrder, defaultModel } = req.body || {};
  const s = req.user.settings;
  if (fallbackEnabled !== undefined) s.fallbackEnabled = Boolean(fallbackEnabled);
  if (fallbackOrder !== undefined) {
    const valid =
      Array.isArray(fallbackOrder) &&
      fallbackOrder.length === PROVIDER_IDS.length &&
      PROVIDER_IDS.every((p) => fallbackOrder.includes(p));
    if (!valid) throw httpError(400, `fallbackOrder must list each provider once: ${PROVIDER_IDS.join(', ')}.`, 'invalid_settings');
    s.fallbackOrder = fallbackOrder;
  }
  if (defaultModel !== undefined) {
    const m = String(defaultModel).trim();
    if (m !== 'auto' && !resolveModel(m)) throw httpError(400, `Unknown model "${m}".`, 'invalid_settings');
    s.defaultModel = m;
  }
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});

export default router;
