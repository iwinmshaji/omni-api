import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Clock, RefreshCw, Zap } from 'lucide-react';
import { api, fmt, timeAgo } from '../lib/api.js';
import { PROVIDERS } from '../../shared/catalog.js';
import { ProviderBadge, Spinner } from '../components/ui.jsx';

const RANGES = [7, 30, 90];

function fillDays(byDay, days) {
  const map = Object.fromEntries(byDay.map((d) => [d._id, d]));
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * 864e5).toISOString().slice(0, 10);
    return { date, requests: map[date]?.requests || 0, errors: map[date]?.errors || 0, tokens: map[date]?.tokens || 0 };
  });
}

export default function Analytics() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setData(await api(`/usage?days=${days}`));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    setData(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const t = data?.totals;
  const series = data ? fillDays(data.byDay, days) : [];
  const maxReq = Math.max(1, ...series.map((d) => d.requests));
  const totalProviderReq = data?.byProvider.reduce((s, p) => s + p.requests, 0) || 1;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>
            Usage <span className="accent">Analytics</span>
          </h1>
          <p className="muted">Requests, tokens and fallbacks across all your providers.</p>
        </div>
        <div className="row">
          <div className="tabs compact">
            {RANGES.map((r) => (
              <button key={r} className={days === r ? 'active' : ''} onClick={() => setDays(r)}>
                {r}d
              </button>
            ))}
          </div>
          <button className="icon-btn" onClick={load} aria-label="Refresh">
            <RefreshCw size={17} />
          </button>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {!data && !error && (
        <div className="center">
          <Spinner />
        </div>
      )}

      {data && (
        <>
          <div className="stats">
            <Stat icon={Activity} label="Requests" value={fmt(t.requests)} />
            <Stat icon={CheckCircle2} label="Success rate" value={t.requests ? `${Math.round((t.success / t.requests) * 100)}%` : '–'} />
            <Stat icon={Zap} label="Total tokens" value={fmt(t.totalTokens)} sub={`${fmt(t.promptTokens)} in · ${fmt(t.completionTokens)} out`} />
            <Stat icon={Clock} label="Avg latency" value={t.requests ? `${fmt(Math.round(t.avgLatency))} ms` : '–'} />
            <Stat icon={RefreshCw} label="Fallbacks" value={fmt(t.fallbacks)} />
          </div>

          <div className="analytics-grid">
            <div className="panel">
              <h4>Requests per day</h4>
              <div className="bars" role="img" aria-label="Requests per day chart">
                {series.map((d) => (
                  <div key={d.date} className="bar-col" title={`${d.date}: ${d.requests} requests, ${d.errors} errors, ${d.tokens} tokens`}>
                    <div className="bar" style={{ height: `${(d.requests / maxReq) * 100}%` }}>
                      {d.errors > 0 && <div className="bar-err" style={{ height: `${(d.errors / d.requests) * 100}%` }} />}
                    </div>
                    {(days <= 7 || Number(d.date.slice(8)) % (days <= 30 ? 5 : 15) === 0) && <span>{d.date.slice(5)}</span>}
                  </div>
                ))}
              </div>
              <p className="muted tiny">
                <span className="legend legend-ok" /> successful <span className="legend legend-err" /> failed
              </p>
            </div>

            <div className="panel">
              <h4>By provider</h4>
              {data.byProvider.length === 0 && <p className="muted small">No successful requests yet.</p>}
              {data.byProvider.map((p) => (
                <div key={p._id} className="hbar">
                  <div className="hbar-label">
                    <span>{PROVIDERS[p._id]?.label || p._id}</span>
                    <span className="muted small">
                      {fmt(p.requests)} req · {fmt(p.tokens)} tok
                    </span>
                  </div>
                  <div className="hbar-track">
                    <div className={`hbar-fill fill-${p._id}`} style={{ width: `${(p.requests / totalProviderReq) * 100}%` }} />
                  </div>
                </div>
              ))}
              {data.byModel.length > 0 && (
                <>
                  <h4 className="mt">Top models</h4>
                  <ul className="plain-list">
                    {data.byModel.map((m) => (
                      <li key={m._id}>
                        <ProviderBadge provider={m.provider} /> <code>{m._id}</code>
                        <span className="muted small"> {fmt(m.requests)} req</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <h4>Recent requests</h4>
            {data.recent.length === 0 ? (
              <p className="muted small">Nothing yet – try the Playground or call the API.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Source</th>
                      <th>Requested</th>
                      <th>Served by</th>
                      <th>Status</th>
                      <th>Tokens</th>
                      <th>Latency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((r) => (
                      <tr key={r._id}>
                        <td>{timeAgo(r.createdAt)}</td>
                        <td>{r.source}</td>
                        <td><code>{r.requestedModel}</code></td>
                        <td>
                          {r.provider && <ProviderBadge provider={r.provider} />} {r.model}
                          {r.fallbackUsed && <span className="tag tag-warn">fallback</span>}
                        </td>
                        <td>
                          <span className={`tag ${r.status === 'success' ? 'tag-ok' : 'tag-error'}`} title={r.error || ''}>
                            {r.status}
                          </span>
                        </td>
                        <td>{fmt(r.totalTokens)}</td>
                        <td>{fmt(r.latencyMs)} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub }) {
  return (
    <div className="panel stat">
      <Icon size={22} className="accent" />
      <div>
        <div className="muted small">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="muted tiny">{sub}</div>}
      </div>
    </div>
  );
}
