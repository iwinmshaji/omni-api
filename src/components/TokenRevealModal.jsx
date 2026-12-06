import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Modal, SecretBox } from './ui.jsx';

export default function TokenRevealModal() {
  const { revealToken, setRevealToken, user } = useAuth();
  const [saved, setSaved] = useState(false);
  const close = () => {
    setRevealToken(null);
    setSaved(false);
  };
  return (
    <Modal open={Boolean(revealToken)} title="Save your access token">
      <div className="alert alert-warn">
        <ShieldAlert size={18} />
        <span>
          A username alone is not secure, so this token is what proves you are <b>{user?.username}</b>. It is shown only once.
          You need it to sign in on another device or after clearing your browser.
        </span>
      </div>
      <SecretBox value={revealToken || ''} />
      <label className="check">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I saved my access token somewhere safe
      </label>
      <button className="btn btn-primary btn-block" disabled={!saved} onClick={close}>
        Done
      </button>
    </Modal>
  );
}
