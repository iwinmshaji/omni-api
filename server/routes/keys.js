import { Router } from 'express';
import mongoose from 'mongoose';
import ApiKey from '../models/ApiKey.js';
import { requireUser } from '../middleware/auth.js';
import { randomToken, sha256 } from '../lib/crypto.js';
import { httpError } from '../lib/errors.js';

const router = Router();
router.use(requireUser);
const MAX_ACTIVE_KEYS = 10;

function newSecret() {
  const secret = randomToken('omni_sk_', 24);
  return { secret, fields: { hash: sha256(secret), prefix: secret.slice(0, 12), last4: secret.slice(-4) } };
}

async function ownKey(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Key not found.', 'not_found');
  const key = await ApiKey.findOne({ _id: req.params.id, userId: req.user._id });
  if (!key) throw httpError(404, 'Key not found.', 'not_found');
  return key;
}

router.get('/', async (req, res) => {
  const keys = await ApiKey.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ keys: keys.map((k) => k.toPublic()) });
});

router.post('/', async (req, res) => {
  const name = String(req.body?.name || 'Default key').trim().slice(0, 60) || 'Default key';
  const active = await ApiKey.countDocuments({ userId: req.user._id, revokedAt: null });
  if (active >= MAX_ACTIVE_KEYS) throw httpError(400, `You can have at most ${MAX_ACTIVE_KEYS} active keys. Revoke one first.`, 'key_limit');
  const { secret, fields } = newSecret();
  const key = await ApiKey.create({ userId: req.user._id, name, ...fields });
  res.status(201).json({ key: key.toPublic(), secret });
});

router.post('/:id/regenerate', async (req, res) => {
  const key = await ownKey(req);
  const { secret, fields } = newSecret();
  Object.assign(key, fields, { regeneratedAt: new Date(), revokedAt: undefined });
  await key.save();
  res.json({ key: key.toPublic(), secret });
});

router.post('/:id/revoke', async (req, res) => {
  const key = await ownKey(req);
  key.revokedAt = new Date();
  await key.save();
  res.json({ key: key.toPublic() });
});

router.delete('/:id', async (req, res) => {
  const key = await ownKey(req);
  await key.deleteOne();
  res.json({ ok: true });
});

export default router;
