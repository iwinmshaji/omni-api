import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Columns3, Play, Plus, RefreshCw, Trash2, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, fmt } from '../lib/api.js';
import ModelSelect from '../components/ModelSelect.jsx';
import { CopyButton, ProviderBadge, Spinner } from '../components/ui.jsx';

const MAX_COMPARE = 3;

export default function Playground() {
  const { user, refresh } = useAuth();
  const connected = new Set(user.providers.filter((p) => p.connected).map((p) => p.provider));
  const [models, setModels] = useState([user.settings.defaultModel || 'auto']);
  const [system, setSystem] = useState('');
  const [prompt, setPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [fallback, setFallback] = useState(user.settings.fallbackEnabled);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    setResults(models.map((m) => ({ model: m, loading: true })));
    const body = { prompt, system: system.trim() || undefined, temperature, max_tokens: maxTokens, fallback };
    await Promise.all(
      models.map(async (model, i) => {
        let entry;
        try {
          entry = { model, data: await api('/playground/chat', { method: 'POST', body: { ...body, model } }) };
        } catch (err) {
          entry = { model, error: err.message, attempts: err.data?.attempts };
        }
        setResults((prev) => prev.map((r, j) => (j === i ? entry : r)));
      })
    );
    setBusy(false);
    refresh();
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>
            AI <span className="accent">Playground</span>
          </h1>
          <p className="muted">Test models, compare responses side by side, and watch fallback in action.</p>
        </div>
      </header>

      {connected.size === 0 && (
        <div className="alert alert-warn">
          <AlertTriangle size={18} /> No provider keys connected yet.&nbsp;<Link to="/profile">Add a key on your Profile</Link>&nbsp;to start.
        </div>
      )}

      <div className="play-grid">
        <aside className="panel play-controls">
          <h4>
            <Columns3 size={16} /> Models {models.length > 1 && <span className="muted small">(compare)</span>}
          </h4>
          {models.map((m, i) => (
            <div key={i} className="row">
              <ModelSelect
                value={m}
                connected={connected}
                onChange={(v) => setModels((arr) => arr.map((x, j) => (j === i ? v : x)))}
                aria-label={`Model ${i + 1}`}
              />
              {models.length > 1 && (
                <button className="icon-btn" onClick={() => setModels((arr) => arr.filter((_, j) => j !== i))} aria-label="Remove model">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
          {models.length < MAX_COMPARE && (
            <button className="btn btn-sm btn-ghost" onClick={() => setModels((a) => [...a, 'auto'])}>
              <Plus size={14} /> Compare another model
            </button>
          )}

          <label>
            Temperature <span className="muted">{temperature}</span>
            <input type="range" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
          </label>
          <label>
            Max tokens
            <input type="number" min="1" max="16384" value={maxTokens} onChange={(e) => setMaxTokens(Number(e.target.value) || 1024)} />
          </label>
          <label className="check">
            <input type="checkbox" checked={fallback} onChange={(e) => setFallback(e.target.checked)} /> Automatic fallback
          </label>
          <p className="muted tiny">Fallback order is set on your Profile page.</p>
        </aside>

        <section className="play-main">
          <div className="panel">
            <label>
              System prompt <span className="muted">(optional)</span>
              <input value={system} onChange={(e) => setSystem(e.target.value)} placeholder="You are a helpful assistant." />
            </label>
            <label>
              Prompt
              <textarea
                rows={5}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && run()}
                placeholder="Ask anything… (Ctrl/⌘ + Enter to run)"
              />
            </label>
            <div className="row end">
              <button className="btn btn-primary" onClick={run} disabled={busy || !connected.size || !prompt.trim()}>
                {busy ? <Spinner /> : <Play size={16} />} Run{models.length > 1 ? ` ${models.length} models` : ''}
              </button>
            </div>
          </div>

          <div className={`results cols-${results.length || 1}`}>
            {results.map((r, i) => (
              <div key={i} className={`panel result ${r.error ? 'error' : ''}`}>
                {r.loading ? (
                  <div className="center">
                    <Spinner /> <span className="muted">Waiting for {r.model}…</span>
                  </div>
                ) : r.error ? (
                  <>
                    <div className="result-head">
                      <b>{r.model}</b>
                      <span className="tag tag-error">failed</span>
                    </div>
                    <p>{r.error}</p>
                    {r.attempts && <Attempts attempts={r.attempts} />}
                  </>
                ) : (
                  <>
                    <div className="result-head">
                      <ProviderBadge provider={r.data.provider} />
                      <b>{r.data.model}</b>
                      {r.data.omni.fallback_used && (
                        <span className="tag tag-warn">
                          <RefreshCw size={12} /> fallback
                        </span>
                      )}
                    </div>
                    <div className="result-meta muted small">
                      <span>
                        <Clock size={13} /> {fmt(r.data.omni.latency_ms)} ms
                      </span>
                      <span>
                        <Zap size={13} /> {fmt(r.data.usage.total_tokens)} tokens
                      </span>
                      <CopyButton text={r.data.choices[0].message.content} />
                    </div>
                    <div className="pre-wrap result-body">{r.data.choices[0].message.content || <i className="muted">(empty response)</i>}</div>
                    {r.data.omni.fallback_used && <Attempts attempts={r.data.omni.attempts} />}
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Attempts({ attempts }) {
  return (
    <details className="attempts">
      <summary>Route taken ({attempts.length} attempts)</summary>
      <ol>
        {attempts.map((a, i) => (
          <li key={i}>
            <ProviderBadge provider={a.provider} /> {a.model} – <b className={`st-${a.status}`}>{a.status}</b>
            {a.error && <span className="muted"> · {a.error}</span>}
          </li>
        ))}
      </ol>
    </details>
  );
}
