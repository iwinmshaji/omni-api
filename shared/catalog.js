// Shared by the React app and the API. Edit this file to add/rename models.
// Providers rename models often – any model id also works as "provider/model-id"
// (e.g. "openai/gpt-4.1"), so users are never blocked by an outdated list.

export const PROVIDERS = {
  openai: {
    id: 'openai',
    name: 'OpenAI',
    label: 'OpenAI (GPT)',
    keyHint: 'sk-...',
    keysUrl: 'https://platform.openai.com/api-keys',
    defaultModel: 'gpt-4o-mini',
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    label: 'Google Gemini',
    keyHint: 'AIza...',
    keysUrl: 'https://aistudio.google.com/app/apikey',
    defaultModel: 'gemini-2.5-flash',
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude',
    label: 'Anthropic Claude',
    keyHint: 'sk-ant-...',
    keysUrl: 'https://console.anthropic.com/settings/keys',
    defaultModel: 'claude-haiku-5-5',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    label: 'DeepSeek',
    keyHint: 'sk-...',
    keysUrl: 'https://platform.deepseek.com/api_keys',
    defaultModel: 'deepseek-chat',
  },
};

export const PROVIDER_IDS = Object.keys(PROVIDERS);

export const MODELS = [
  { id: 'gpt-4o', provider: 'openai', label: 'GPT-4o' },
  { id: 'gpt-4o-mini', provider: 'openai', label: 'GPT-4o mini' },
  { id: 'gpt-5-mini', provider: 'openai', label: 'GPT-5 mini' },
  { id: 'gemini-2.5-flash', provider: 'gemini', label: 'Gemini 2.5 Flash' },
  { id: 'gemini-2.5-pro', provider: 'gemini', label: 'Gemini 2.5 Pro' },
  { id: 'claude-sonnet-5-5', provider: 'anthropic', label: 'Claude Sonnet 5.5' },
  { id: 'claude-haiku-5-5', provider: 'anthropic', label: 'Claude Haiku 5.5' },
  { id: 'deepseek-chat', provider: 'deepseek', label: 'DeepSeek Chat' },
  { id: 'deepseek-reasoner', provider: 'deepseek', label: 'DeepSeek Reasoner' },
];

/** Resolve a model string to { provider, model } or null. Accepts "auto" (returns null), "provider/model", known ids, or a recognisable prefix. */
export function resolveModel(input) {
  const value = String(input || '').trim();
  if (!value || value === 'auto') return null;
  const slash = value.indexOf('/');
  if (slash > 0) {
    const provider = value.slice(0, slash).toLowerCase();
    const model = value.slice(slash + 1);
    if (PROVIDERS[provider] && model) return { provider, model };
  }
  const known = MODELS.find((m) => m.id === value);
  if (known) return { provider: known.provider, model: known.id };
  const v = value.toLowerCase();
  if (/^(gpt|o\d|chatgpt)/.test(v)) return { provider: 'openai', model: value };
  if (v.startsWith('gemini')) return { provider: 'gemini', model: value };
  if (v.startsWith('claude')) return { provider: 'anthropic', model: value };
  if (v.startsWith('deepseek')) return { provider: 'deepseek', model: value };
  return null;
}
