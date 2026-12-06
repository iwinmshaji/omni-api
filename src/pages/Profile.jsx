import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ExternalLink, KeyRound, LogOut, Plus, RefreshCw, ShieldCheck, Trash2, UserX } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, fmt, timeAgo } from '../lib/api.js';
import { PROVIDERS } from '../../shared/catalog.js';
import ModelSelect from '../components/ModelSelect.jsx';
import { Modal, SecretBox, Spinner } from '../components/ui.jsx';

export default function Profile() {
  const { user, setUser, rotate, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const confirmRotate = async () => {
    if (!window.confirm('Create a new access token? Your current token stops working on every other device.')) return;
    try {
      await rotate();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const deleteAccount = async () => {
    const typed = window.prompt(`This permanently deletes your account, provider keys, OmniAPI keys and usage history.\nType "${user.username}" to confirm.`);
    if (typed !== user.username) return;
    try {
      await api('/auth/account', { method: 'DELETE' });
      logout();
      navigate('/');
      toast('Account deleted');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>
            Your <span className="accent">Profile</span>
          </h1>
          <p className="muted">Connect providers, issue OmniAPI keys and control how requests are routed.</p>
        </div>
      </header>

      <section className="panel account">
        <div className="account-id">
          <span className="avatar avatar-lg">{user.username[0].toUpperCase()}</span>
          <div>
            <h3>{user.username}</h3>
            <p className="muted small">Member since {new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="row wrap">
          <button className="btn btn-sm btn-ghost" onClick={confirmRotate}>
            <RefreshCw size={14} /> New access token
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => { logout(); navigate('/'); }}>
            <LogOut size={14} /> Sign out
          </button>
          <button className="btn btn-sm btn-danger" onClick={deleteAccount}>
            <UserX size={14} /> Delete account
          </button>
        </div>
      </section>

      <h2 className="section-title">
        <ShieldCheck size={20} className="accent" /> Provider keys
      </h2>
      <p className="muted small">Keys are encrypted before they reach the database and are never shown again. You are billed by each provider directly.</p>
      <div className="provider-grid">
        {user.providers.map((p) => (
          <ProviderCard key={p.provider} info={p} onUser={(providers) => setUser((u) => ({ ...u, providers }))} />
        ))}
      </div>

      <OmniKeys />
      <RoutingSettings />
    </div>
  );
}

function ProviderCard({ info, onUser }) {
  const toast = useToast();
  const meta = PROVIDERS[info.provider];
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState('');

  const call = async (kind, fn) => {
    setBusy(kind);
    try {
      const res = await fn();
      onUser(res.providers);
      if (res.test) toast(res.test.message, res.test.ok ? 'success' : 'error');
      return res;
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const res = await call('save', () => api(`/providers/${info.provider}`, { method: 'PUT', body: { apiKey: key.trim() } }));
    if (res) setKey('');
  };

  return (
    <div className={`panel provider-card ${info.connected ? 'is-connected' : ''}`}>
      <div className="row between">
        <h4>
          <span className={`ps-icon ps-${info.provider}`}>{meta.name[0]}</span> {meta.label}
        </h4>
        <span className={`tag ${info.status === 'ok' ? 'tag-ok' : info.status === 'error' ? 'tag-error' : info.connected ? 'tag-warn' : ''}`}>
          {info.connected ? (info.status === 'ok' ? 'working' : info.status === 'error' ? 'error' : 'untested') : 'not connected'}
        </span>
      </div>
      {info.connected && (
        <p className="muted small">
          Key ending <code>…{info.last4}</code> · tested {timeAgo(info.testedAt)}
        </p>
      )}
      {info.status === 'error' && info.lastError && <p className="small error-text">{info.lastError}</p>}
      <form onSubmit={save} className="row">
        <input
          type="password"
          autoComplete="off"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={info.connected ? 'Replace key…' : meta.keyHint}
          aria-label={`${meta.label} API key`}
        />
        <button className="btn btn-sm btn-primary" disabled={!key.trim() || busy}>
          {busy === 'save' ? <Spinner /> : 'Save'}
        </button>
      </form>
      <div className="row between">
        <a href={meta.keysUrl} target="_blank" rel="noreferrer" className="small">
          Get a key <ExternalLink size={12} />
        </a>
        {info.connected && (
          <div className="row">
            <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => call('test', () => api(`/providers/${info.provider}/test`, { method: 'POST' }))}>
              {busy === 'test' ? <Spinner /> : 'Test'}
            </button>
            <button
              className="icon-btn"
              aria-label="Remove key"
              disabled={busy}
              onClick={() => window.confirm(`Remove your ${meta.label} key?`) && call('del', () => api(`/providers/${info.provider}`, { method: 'DELETE' }))}
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function OmniKeys() {
  const toast = useToast();
  const [keys, setKeys] = useState(null);
  const [name, setName] = useState('');
  const [secret, setSecret] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api('/keys')
      .then((r) => setKeys(r.keys))
      .catch((err) => toast(err.message, 'error'));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = async (fn) => {
    setBusy(true);
    try {
      const r = await fn();
      if (r?.secret) setSecret(r.secret);
      await load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const create = (e) => {
    e.preventDefault();
    act(() => api('/keys', { method: 'POST', body: { name: name.trim() || 'Default key' } })).then(() => setName(''));
  };

  return (
    <>
      <h2 className="section-title">
        <KeyRound size={20} className="accent" /> OmniAPI keys
      </h2>
      <div className="panel">
        <form onSubmit={create} className="row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name, e.g. My portfolio app" maxLength={60} aria-label="Key name" />
          <button className="btn btn-primary" disabled={busy}>
            <Plus size={16} /> Create key
          </button>
        </form>

        {!keys ? (
          <div className="center">
            <Spinner />
          </div>
        ) : keys.length === 0 ? (
          <p className="muted small">No keys yet. Create one to call the API from your own apps.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key</th>
                  <th>Requests</th>
                  <th>Last used</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} className={k.active ? '' : 'dim'}>
                    <td>{k.name}</td>
                    <td><code>{k.preview}</code></td>
                    <td>{fmt(k.requestCount)}</td>
                    <td>{timeAgo(k.lastUsedAt)}</td>
                    <td>
                      <span className={`tag ${k.active ? 'tag-ok' : 'tag-error'}`}>{k.active ? 'active' : 'revoked'}</span>
                    </td>
                    <td className="row end">
                      <button
                        className="btn btn-sm btn-ghost"
                        disabled={busy}
                        onClick={() => window.confirm('Regenerate? The old secret stops working immediately.') && act(() => api(`/keys/${k.id}/regenerate`, { method: 'POST' }))}
                      >
                        <RefreshCw size={13} /> {k.active ? 'Regenerate' : 'Reactivate'}
                      </button>
                      {k.active ? (
                        <button className="btn btn-sm btn-danger" disabled={busy} onClick={() => window.confirm(`Revoke "${k.name}"?`) && act(() => api(`/keys/${k.id}/revoke`, { method: 'POST' }))}>
                          Revoke
                        </button>
                      ) : (
                        <button className="icon-btn" aria-label="Delete key" disabled={busy} onClick={() => window.confirm(`Delete "${k.name}" permanently?`) && act(() => api(`/keys/${k.id}`, { method: 'DELETE' }))}>
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(secret)} onClose={() => setSecret(null)} title="Your new OmniAPI key">
        <p className="muted small">Copy it now – for your security it will not be shown again.</p>
        <SecretBox value={secret || ''} />
        <button className="btn btn-primary btn-block" onClick={() => setSecret(null)}>
          I copied it
        </button>
      </Modal>
    </>
  );
}

function RoutingSettings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const connected = new Set(user.providers.filter((p) => p.connected).map((p) => p.provider));
  const { fallbackEnabled, fallbackOrder, defaultModel } = user.settings;

  const save = async (patch) => {
    try {
      const r = await api('/settings', { method: 'PUT', body: patch });
      setUser(r.user);
      toast('Routing settings saved', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const move = (i, dir) => {
    const order = [...fallbackOrder];
    [order[i], order[i + dir]] = [order[i + dir], order[i]];
    save({ fallbackOrder: order });
  };

  return (
    <>
      <h2 className="section-title">
        <RefreshCw size={20} className="accent" /> Routing & fallback
      </h2>
      <div className="panel routing">
        <div>
          <label>
            <span>
              Default model (used when a request omits <code>model</code>)
            </span>
            <ModelSelect value={defaultModel} connected={connected} onChange={(v) => save({ defaultModel: v })} />
          </label>
          <label className="check">
            <input type="checkbox" checked={fallbackEnabled} onChange={(e) => save({ fallbackEnabled: e.target.checked })} />
            Automatic fallback when a provider fails or hits its limit
          </label>
        </div>
        <div>
          <p className="small">Provider order (used for "auto" and fallback):</p>
          <ol className="order-list">
            {fallbackOrder.map((p, i) => (
              <li key={p} className={connected.has(p) ? '' : 'dim'}>
                <span>
                  {i + 1}. {PROVIDERS[p].label} {!connected.has(p) && <span className="muted tiny">(not connected)</span>}
                </span>
                <span className="row">
                  <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p} up`}>
                    <ArrowUp size={15} />
                  </button>
                  <button className="icon-btn" disabled={i === fallbackOrder.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p} down`}>
                    <ArrowDown size={15} />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
