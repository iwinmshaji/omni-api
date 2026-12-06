import { Router } from 'express';
import User from '../models/User.js';
import ApiKey from '../models/ApiKey.js';
import UsageLog from '../models/UsageLog.js';
import { requireUser } from '../middleware/auth.js';
import { randomToken, sha256, safeEqual } from '../lib/crypto.js';
import { httpError } from '../lib/errors.js';

const router = Router();
const USERNAME_RE = /^[a-zA-Z0-9_-]{3,24}$/;
const RESERVED = new Set(['admin', 'root', 'omniapi', 'api', 'support', 'system', 'guest']);

function validUsername(raw) {
  const username = String(raw || '').trim();
  if (!USERNAME_RE.test(username)) {
    throw httpError(400, 'Username must be 3–24 characters: letters, numbers, "_" or "-".', 'invalid_username');
  }
  if (RESERVED.has(username.toLowerCase())) throw httpError(400, 'That username is reserved.', 'invalid_username');
  return username;
}

// Claim a new username → returns a private access token (shown once).
router.post('/enter', async (req, res) => {
  const username = validUsername(req.body?.username);
  if (await User.exists({ username: username.toLowerCase() })) {
    throw httpError(409, 'This username is already taken. If it is yours, continue with your access token.', 'username_taken');
  }
  const accessToken = randomToken('omni_at_', 32);
  let user;
  try {
    user = await User.create({ username: username.toLowerCase(), displayName: username, accessTokenHash: sha256(accessToken) });
  } catch (err) {
    if (err.code === 11000) throw httpError(409, 'This username was just taken. Try another.', 'username_taken');
    throw err;
  }
  res.status(201).json({ user: user.toPublic(), accessToken });
});

// Continue on another device / after clearing the browser.
router.post('/restore', async (req, res) => {
  const username = String(req.body?.username || '').trim().toLowerCase();
  const accessToken = String(req.body?.accessToken || '').trim();
  const user = username && (await User.findOne({ username }));
  if (!user || !safeEqual(user.accessTokenHash, sha256(accessToken))) {
    throw httpError(401, 'Username and access token do not match.', 'invalid_credentials');
  }
  res.json({ user: user.toPublic() });
});

router.get('/me', requireUser, (req, res) => res.json({ user: req.user.toPublic() }));

// New access token; the old one stops working immediately (signs out other devices).
router.post('/rotate', requireUser, async (req, res) => {
  const accessToken = randomToken('omni_at_', 32);
  req.user.accessTokenHash = sha256(accessToken);
  await req.user.save();
  res.json({ accessToken });
});

router.delete('/account', requireUser, async (req, res) => {
  const userId = req.user._id;
  await Promise.all([ApiKey.deleteMany({ userId }), UsageLog.deleteMany({ userId }), User.deleteOne({ _id: userId })]);
  res.json({ ok: true });
});

export default router;
