import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner } from './ui.jsx';

export default function RequireUser({ title, children }) {
  const { user, loading, setLoginOpen } = useAuth();
  if (loading) {
    return (
      <div className="page center">
        <Spinner />
      </div>
    );
  }
  if (user) return children;
  return (
    <div className="page center">
      <div className="panel gate">
        <Lock size={34} className="accent" />
        <h2>{title}</h2>
        <p className="muted">Enter a username to use this page. No email or password needed.</p>
        <button className="btn btn-primary" onClick={() => setLoginOpen(true)}>
          Enter username
        </button>
      </div>
    </div>
  );
}
