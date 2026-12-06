import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BarChart3, BookOpen, Code2, Gamepad2, Infinity as InfinityIcon, Layers, Play, RefreshCw, Rocket, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { PROVIDERS, PROVIDER_IDS } from '../../shared/catalog.js';
import { Logo, Spinner } from '../components/ui.jsx';
import ModelSelect from '../components/ModelSelect.jsx';

const FEATURES = [
  { icon: Layers, title: 'Multi-Provider Access', text: 'Connect multiple AI providers in one platform.' },
  { icon: RefreshCw, title: 'Smart Fallback', text: 'Automatic model switching when limits or errors occur.' },
  { icon: BarChart3, title: 'Usage Analytics', text: 'Track your API usage and manage your quota.' },
  { icon: ShieldCheck, title: 'Secure Key Management', text: 'Safely manage and revoke your API keys.' },
  { icon: Gamepad2, title: 'AI Playground', text: 'Test different models with ease.' },
];

function MiniPlayground() {
  const { user, setLoginOpen } = useAuth();
  const navigate = useNavigate();
  const [model, setModel] = useState('auto');
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const connected = new Set(user?.providers.filter((p) => p.connected).map((p) => p.provider));

  const run = async () => {
    if (!user) return setLoginOpen(true);
    if (!connected.size) return navigate('/profile');
    if (!prompt.trim()) return;
    setBusy(true);
    setResult(null);
    try {
      const r = await api('/playground/chat', { method: 'POST', body: { model, prompt, max_tokens: 400 } });
      setResult({ ok: true, text: r.choices[0].message.content, meta: `${r.provider} · ${r.model} · ${r.omni.latency_ms} ms` });
    } catch (err) {
      setResult({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel mini-play">
      <div className="mini-play-head">
        <div>
          <h3>
            <Code2 size={20} className="accent" /> Try the <span className="accent">AI</span> Playground
          </h3>
          <p className="muted small">Test models, compare responses, and explore their capabilities.</p>
        </div>
        <ModelSelect value={model} onChange={setModel} connected={user ? connected : null} aria-label="Model" />
      </div>
      <div className="mini-play-row">
        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && run()}
          placeholder={user ? (connected.size ? 'Ask anything…' : 'Connect a provider key on your Profile first') : 'Ask anything… (enter a username to run)'}
          aria-label="Prompt"
        />
        <button className="btn btn-primary" onClick={run} disabled={busy}>
          {busy ? <Spinner /> : <Play size={16} />} Run
        </button>
      </div>
      {result && (
        <div className={`mini-result ${result.ok ? '' : 'error'}`}>
          {result.meta && <div className="mini-meta">{result.meta}</div>}
          <div className="pre-wrap">{result.text}</div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const { user, setLoginOpen } = useAuth();
  const navigate = useNavigate();
  const getStarted = () => (user ? navigate('/profile') : setLoginOpen(true));

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="pill">
            <span className="dot" /> Unified AI API Gateway
          </span>
          <h1 className="hero-title">
            Omni<span className="accent-grad">API</span>
          </h1>
          <p className="hero-tagline">
            <span className="gold">One API. Multiple AI Models.</span>
            <br />
            <span className="accent">Unlimited</span> Possibilities.
          </p>
          <p className="hero-desc">
            Connect OpenAI, Google Gemini, Claude and DeepSeek through a single platform. Manage your keys, switch models, and
            explore the power of multiple AI models – all in one place.
          </p>
          <div className="hero-cta">
            <button className="btn btn-primary btn-lg" onClick={getStarted}>
              <Rocket size={18} /> Get Started <ArrowRight size={16} />
            </button>
            <Link to="/docs" className="btn btn-ghost btn-lg">
              <BookOpen size={18} /> View Docs
            </Link>
          </div>
        </div>
        <div className="jp-vertical" aria-hidden="true">
          無限の可能性
        </div>
      </section>

      <section className="panel providers-strip">
        <div className="ps-label">
          Powered by
          <br />
          <b>Leading AI Providers</b>
        </div>
        <div className="ps-list">
          {PROVIDER_IDS.map((p) => (
            <div key={p} className="ps-item">
              <span className={`ps-icon ps-${p}`}>{PROVIDERS[p].name[0]}</span>
              <span>{PROVIDERS[p].label}</span>
            </div>
          ))}
        </div>
        <div className="ps-end">
          One Endpoint.
          <br />
          Multiple Models.
          <InfinityIcon size={42} className="accent" />
        </div>
      </section>

      <section className="features">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="panel feature">
            <Icon size={28} className="accent" />
            <div>
              <h4>{title}</h4>
              <p className="muted small">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="home-bottom">
        <div className="panel about">
          <div>
            <span className="eyebrow">◎ About OmniAPI</span>
            <h3>Simplify AI Integration</h3>
            <p className="muted">
              OmniAPI is a unified AI API management platform that lets developers access multiple AI models through a single API.
              No complex setup, no multiple endpoints – just one powerful gateway.
            </p>
            <Link to="/docs" className="btn btn-sm btn-ghost">
              Learn More <ArrowRight size={14} />
            </Link>
          </div>
          <div className="about-logo" aria-hidden="true">
            <Logo size={150} />
          </div>
        </div>
        <MiniPlayground />
      </section>
    </div>
  );
}
