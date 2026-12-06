// Quick checks that need no database or provider keys:  npm test
import assert from 'node:assert/strict';

process.env.ENCRYPTION_KEY ||= 'a'.repeat(64);
const { encrypt, decrypt } = await import('./lib/crypto.js');
const { buildChain, parseChatBody } = await import('./lib/gateway.js');
const { resolveModel } = await import('../shared/catalog.js');

// crypto round trip
const secret = 'sk-test-1234567890';
const enc = encrypt(secret);
assert.notEqual(enc, secret);
assert.equal(decrypt(enc), secret);

// model resolution
assert.deepEqual(resolveModel('openai/gpt-4.1'), { provider: 'openai', model: 'gpt-4.1' });
assert.deepEqual(resolveModel('claude-sonnet-5-5'), { provider: 'anthropic', model: 'claude-sonnet-5-5' });
assert.equal(resolveModel('auto'), null);
assert.equal(resolveModel('llama-3'), null);

// fallback chains
const order = ['anthropic', 'openai', 'gemini', 'deepseek'];
const connected = new Set(['openai', 'gemini']);
assert.deepEqual(
  buildChain({ model: 'auto', fallback: true, connected, order }).map((s) => s.provider),
  ['openai', 'gemini']
);
assert.equal(buildChain({ model: 'auto', fallback: false, connected, order }).length, 1);
assert.deepEqual(
  buildChain({ model: 'claude-haiku-5-5', fallback: true, connected, order }).map((s) => s.provider),
  ['anthropic', 'openai', 'gemini'] // primary kept (will be skipped: not connected), then fallbacks
);
assert.deepEqual(
  buildChain({ model: 'gpt-4o', fallback: true, fallbackModels: ['gemini-2.5-pro'], connected, order }).map((s) => s.model),
  ['gpt-4o', 'gemini-2.5-pro']
);
assert.throws(() => buildChain({ model: 'nope', fallback: true, connected, order }), /Unknown model/);

// request validation
assert.equal(parseChatBody({ prompt: 'hi' }).messages[0].role, 'user');
assert.throws(() => parseChatBody({ messages: [] }), /messages/);
assert.throws(() => parseChatBody({ prompt: 'hi', temperature: 5 }), /temperature/);
assert.throws(() => parseChatBody({ prompt: 'hi', stream: true }), /Streaming/);

console.log('✔ OmniAPI self-test passed');
