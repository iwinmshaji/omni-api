import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page center">
      <div className="panel gate">
        <h1 className="accent-grad">404</h1>
        <p className="muted">This page drifted out of the multiverse.</p>
        <Link to="/" className="btn btn-primary">Back home</Link>
      </div>
    </div>
  );
}
