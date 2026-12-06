import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} OmniAPI. Built for Developers. Powered by Innovation.</span>
      <nav>
        <Link to="/docs">Documentation</Link>
        <span>|</span>
        <Link to="/pricing#terms">Terms of Service</Link>
        <span>|</span>
        <Link to="/pricing#privacy">Privacy Policy</Link>
      </nav>
    </footer>
  );
}
