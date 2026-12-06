import { useState } from 'react';
import { KeyRound, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Modal, Spinner } from './ui.jsx';

export default function UsernameModal() {
  const { loginOpen, setLoginOpen, enter, restore } = useAuth();
  const [mode, setMode] = useState('new');
  const [username, setUsername] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'new') await enter(username.trim());
      else await restore(username.trim(), token.trim());
      setUsername('');
      setToken('');
    } catch (err) {
      setError(err.message);
      if (err.code === 'username_taken') setMode('restore');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={loginOpen} onClose={() => setLoginOpen(false)} title="Welcome to OmniAPI">
      <div className="tabs">
        <button className={mode === 'new' ? 'active' : ''} onClick={() => { setMode('new'); setError(''); }}>
          <UserPlus size={15} /> New username
        </button>
        <button className={mode === 'restore' ? 'active' : ''} onClick={() => { setMode('restore'); setError(''); }}>
          <KeyRound size={15} /> I have an access token
        </button>
      </div>

      <form onSubmit={submit} className="form">
        <p className="muted small">
          {mode === 'new'
            ? 'No email or password. Pick a username and we give you a private access token that protects your API keys.'
            : 'Enter your username and the access token you saved when you created it.'}
        </p>
        <label>
          Username
          <input
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. ims"
            maxLength={24}
            pattern="[a-zA-Z0-9_\-]{3,24}"
            title="3–24 letters, numbers, _ or -"
            required
          />
        </label>
        {mode === 'restore' && (
          <label>
            Access token
            <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="omni_at_..." required />
          </label>
        )}
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? <Spinner /> : mode === 'new' ? 'Continue' : 'Restore session'}
        </button>
      </form>
    </Modal>
  );
}
