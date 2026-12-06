import User from '../models/User.js';
import ApiKey from '../models/ApiKey.js';
import { sha256 } from '../lib/crypto.js';
import { httpError } from '../lib/errors.js';

const bearer = (req) => (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();

/** Website session: the private access token issued when a username is claimed. */
export async function requireUser(req, _res, next) {
  const token = bearer(req);
  if (!token.startsWith('omni_at_')) throw httpError(401, 'Sign in with your username to continue.', 'unauthorized');
  const user = await User.findOne({ accessTokenHash: sha256(token) });
  if (!user) throw httpError(401, 'Your session is no longer valid. Enter your username and access token again.', 'unauthorized');
  req.user = user;
  next();
}

/** Public gateway: an OmniAPI key (omni_sk_...). */
export async function requireApiKey(req, _res, next) {
  const key = bearer(req) || req.get('x-api-key') || '';
  if (!key.startsWith('omni_sk_')) {
    throw httpError(401, 'Missing OmniAPI key. Send "Authorization: Bearer omni_sk_...".', 'invalid_api_key');
  }
  const apiKey = await ApiKey.findOne({ hash: sha256(key) });
  if (!apiKey || apiKey.revokedAt) throw httpError(401, 'This OmniAPI key is invalid or has been revoked.', 'invalid_api_key');
  const user = await User.findById(apiKey.userId);
  if (!user) throw httpError(401, 'The account for this key no longer exists.', 'invalid_api_key');
  req.user = user;
  req.apiKey = apiKey;
  next();
}
