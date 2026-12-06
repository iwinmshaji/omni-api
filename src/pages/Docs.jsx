import { useState } from 'react';
import { MODELS, PROVIDERS } from '../../shared/catalog.js';
import { CodeBlock } from '../components/ui.jsx';

const BASE = typeof window !== 'undefined' ? `${window.location.origin}/api/v1` : 'https://your-site.netlify.app/api/v1';

const EXAMPLES = {
  curl: `curl ${BASE}/chat/completions \\
  -H "Authorization: Bearer $OMNIAPI_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-4o-mini",
    "messages": [{ "role": "user", "content": "Explain recursion in one sentence." }]
  }'`,
  javascript: `// Node 18+ or the browser – no SDK needed
const res = await fetch("${BASE}/chat/completions", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.OMNIAPI_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "claude-sonnet-5-5",
    messages: [
      { role: "system", content: "You are a concise assistant." },
      { role: "user", content: "Give me 3 startup ideas." },
    ],
    temperature: 0.7,
    max_tokens: 500,
    fallback_models: ["gpt-4o-mini", "gemini-2.5-flash"],
  }),
});

const data = await res.json();
if (!res.ok) throw new Error(data.error.message);
console.log(data.choices[0].message.content);
console.log("Served by:", data.provider, data.model, "fallback:", data.omni.fallback_used);`,
  python: `import os, requests

res = requests.post(
    "${BASE}/chat/completions",
    headers={"Authorization": f"Bearer {os.environ['OMNIAPI_KEY']}"},
    json={
        "model": "auto",  # best available provider, in your fallback order
        "messages": [{"role": "user", "content": "Write a haiku about APIs."}],
        "max_tokens": 200,
    },
    timeout=30,
)
data = res.json()
res.raise_for_status()
print(data["choices"][0]["message"]["content"])
print("Served by:", data["provider"], data["model"])`,
  openai: `# Python: the official OpenAI SDK works too – just change base_url
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["OMNIAPI_KEY"], base_url="${BASE}")
reply = client.chat.completions.create(
    model="gemini-2.5-flash",
    messages=[{"role": "user", "content": "Hello!"}],
)
print(reply.choices[0].message.content)`,
};

const RESPONSE = `{
  "id": "omni-3kF9...",
  "object": "chat.completion",
  "created": 1796543394,
  "model": "gpt-4o-mini",
  "provider": "openai",
  "choices": [
    { "index": 0, "message": { "role": "assistant", "content": "..." }, "finish_reason": "stop" }
  ],
  "usage": { "prompt_tokens": 12, "completion_tokens": 48, "total_tokens": 60 },
  "omni": {
    "requested_model": "claude-sonnet-5-5",
    "fallback_used": true,
    "latency_ms": 1840,
    "attempts": [
      { "provider": "anthropic", "model": "claude-sonnet-5-5", "status": "error", "httpStatus": 429, "error": "rate limit" },
      { "provider": "openai", "model": "gpt-4o-mini", "status": "success" }
    ]
  }
}`;

const SECTIONS = [
  ['quickstart', 'Quick start'],
  ['auth', 'Authentication'],
  ['chat', 'Chat completions'],
  ['examples', 'Code examples'],
  ['models', 'Models'],
  ['fallback', 'Fallback'],
  ['errors', 'Errors & limits'],
];

export default function Docs() {
  const [tab, setTab] = useState('javascript');
  return (
    <div className="page docs">
      <aside className="panel docs-nav">
        <h4>Documentation</h4>
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </aside>

      <article className="docs-body">
        <h1>
          OmniAPI <span className="accent">Docs</span>
        </h1>

        <section id="quickstart" className="panel">
          <h2>Quick start</h2>
          <ol>
            <li>Enter a username (top right) and save the access token you are shown.</li>
            <li>On <b>Profile</b>, add at least one provider key (OpenAI, Gemini, Claude or DeepSeek).</li>
            <li>On <b>Profile → OmniAPI keys</b>, create a key. It starts with <code>omni_sk_</code> and is shown once.</li>
            <li>Call <code>POST {BASE}/chat/completions</code> with that key.</li>
          </ol>
        </section>

        <section id="auth" className="panel">
          <h2>Authentication</h2>
          <p>Send your OmniAPI key as a bearer token:</p>
          <CodeBlock lang="http" code={'Authorization: Bearer omni_sk_xxxxxxxxxxxxxxxx'} />
          <p className="muted">
            Keep keys on your server. OmniAPI stores only a hash of each key, so a lost key cannot be recovered – regenerate it on the
            Profile page instead. Your provider keys are encrypted (AES-256-GCM) and never returned by the API.
          </p>
        </section>

        <section id="chat" className="panel">
          <h2>Chat completions</h2>
          <p>
            <span className="tag">POST</span> <code>/api/v1/chat/completions</code> – OpenAI-compatible request and response.
          </p>
          <table className="table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><code>model</code></td><td>string</td><td>A model id, <code>auto</code>, or <code>provider/model-id</code> for unlisted models. Defaults to your Profile setting.</td></tr>
              <tr><td><code>messages</code></td><td>array</td><td>Objects with <code>role</code> (system | user | assistant) and <code>content</code>.</td></tr>
              <tr><td><code>prompt</code></td><td>string</td><td>Shortcut instead of <code>messages</code> (optional <code>system</code> string).</td></tr>
              <tr><td><code>temperature</code></td><td>number</td><td>0–2. Claude is capped at 1; reasoning models ignore it.</td></tr>
              <tr><td><code>max_tokens</code></td><td>integer</td><td>1–16384. Default 1024.</td></tr>
              <tr><td><code>fallback</code></td><td>boolean</td><td>Override your fallback setting for this request.</td></tr>
              <tr><td><code>fallback_models</code></td><td>string[]</td><td>Custom fallback chain (up to 6). Default: your provider order.</td></tr>
            </tbody>
          </table>
          <p>Response:</p>
          <CodeBlock lang="json" code={RESPONSE} />
          <p>
            <span className="tag">GET</span> <code>/api/v1/models</code> – lists models and whether you have a key for each provider.
          </p>
        </section>

        <section id="examples" className="panel">
          <h2>Code examples</h2>
          <div className="tabs">
            {Object.keys(EXAMPLES).map((k) => (
              <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
                {k === 'openai' ? 'OpenAI SDK' : k[0].toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>
          <CodeBlock lang={tab === 'curl' ? 'bash' : tab === 'javascript' ? 'javascript' : 'python'} code={EXAMPLES[tab]} />
        </section>

        <section id="models" className="panel">
          <h2>Models</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Model id</th>
                <th>Provider</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><code>auto</code></td><td>First connected provider in your fallback order</td></tr>
              {MODELS.map((m) => (
                <tr key={m.id}>
                  <td><code>{m.id}</code></td>
                  <td>{PROVIDERS[m.provider].label}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            Any other model works with a prefix, e.g. <code>openai/gpt-4.1</code> or <code>gemini/gemini-2.0-flash</code>.
          </p>
        </section>

        <section id="fallback" className="panel">
          <h2>Fallback</h2>
          <p>
            If the chosen provider returns an error (rate limit, quota, outage, invalid key or timeout), OmniAPI retries with the next
            connected provider in your fallback order, using that provider's default model. The response tells you what happened in{' '}
            <code>omni.attempts</code>.
          </p>
          <p className="muted">
            OmniAPI simplifies switching – it does not bypass provider limits. Every request is billed by, and subject to the limits of,
            the provider that served it, on your own account.
          </p>
        </section>

        <section id="errors" className="panel">
          <h2>Errors & limits</h2>
          <CodeBlock lang="json" code={'{ "error": { "message": "All providers failed. Last error: ...", "code": "all_providers_failed", "attempts": [ ... ] } }'} />
          <table className="table">
            <tbody>
              <tr><td>400</td><td>Invalid request, unknown model, or no providers connected</td></tr>
              <tr><td>401</td><td>Missing, invalid or revoked OmniAPI key</td></tr>
              <tr><td>502</td><td>Every provider in the chain failed</td></tr>
            </tbody>
          </table>
          <p className="muted">
            Streaming is not supported yet. On Netlify's free plan, a request (including fallbacks) must finish in about 10 seconds –
            keep <code>max_tokens</code> moderate for long answers.
          </p>
        </section>
      </article>
    </div>
  );
}
