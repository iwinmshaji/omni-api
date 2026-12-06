import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const PLANS = [
  {
    name: 'Guest',
    price: '₹0',
    note: 'No sign-up',
    features: ['Browse the platform', 'Full API documentation', 'JavaScript & Python examples'],
    cta: 'docs',
  },
  {
    name: 'Developer',
    price: '₹0',
    note: 'Just a username',
    highlight: true,
    features: [
      'Connect GPT, Gemini, Claude & DeepSeek',
      'Up to 10 active OmniAPI keys',
      'Automatic fallback between providers',
      'AI playground with side-by-side compare',
      'Usage & token analytics (90 days)',
    ],
    cta: 'start',
  },
  {
    name: 'Provider costs',
    price: 'Pay-as-you-go',
    note: 'Billed by each provider',
    features: ['You use your own provider keys', 'Each provider bills you directly', 'Provider rate limits still apply'],
    cta: 'docs',
  },
];

export default function Pricing() {
  const { user, setLoginOpen } = useAuth();
  return (
    <div className="page">
      <header className="page-head center-text">
        <div>
          <h1>
            Simple, <span className="accent">honest</span> pricing
          </h1>
          <p className="muted">OmniAPI is free. You bring your own provider keys and pay providers directly for what you use.</p>
        </div>
      </header>

      <div className="pricing">
        {PLANS.map((p) => (
          <div key={p.name} className={`panel plan ${p.highlight ? 'plan-hl' : ''}`}>
            {p.highlight && <span className="pill">Most popular</span>}
            <h3>{p.name}</h3>
            <div className="plan-price">{p.price}</div>
            <p className="muted small">{p.note}</p>
            <ul>
              {p.features.map((f) => (
                <li key={f}>
                  <Check size={16} className="accent" /> {f}
                </li>
              ))}
            </ul>
            {p.cta === 'start' ? (
              user ? (
                <Link to="/profile" className="btn btn-primary btn-block">Go to your profile</Link>
              ) : (
                <button className="btn btn-primary btn-block" onClick={() => setLoginOpen(true)}>Get started free</button>
              )
            ) : (
              <Link to="/docs" className="btn btn-ghost btn-block">Read the docs</Link>
            )}
          </div>
        ))}
      </div>

      <div className="legal">
        <section id="terms" className="panel">
          <h3>Terms of Service</h3>
          <p className="muted">
            OmniAPI forwards your requests to the AI providers you connect. You must follow each provider's terms and usage policies.
            OmniAPI does not bypass provider limits, quotas or billing. The service is provided as-is, without warranty.
          </p>
        </section>
        <section id="privacy" className="panel">
          <h3>Privacy Policy</h3>
          <p className="muted">
            We store your username, your provider keys (encrypted with AES-256-GCM), hashes of your access token and OmniAPI keys, and
            request metadata (model, tokens, latency, status) for analytics. Prompt and response text is not stored. Usage records are
            deleted automatically after 90 days, and deleting your account removes everything.
          </p>
        </section>
      </div>
    </div>
  );
}
