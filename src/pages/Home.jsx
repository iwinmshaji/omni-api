import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Each word pops in one after another when the page opens.
const HEADING = ['Four', 'AI', 'providers.', 'One', 'API', 'key.'];
const ACCENT_WORD = 'One';
const WORD_DELAY = 110; // ms between words

export default function Home() {
  const { user, setLoginOpen } = useAuth();
  const navigate = useNavigate();
  const getStarted = () => (user ? navigate('/profile') : setLoginOpen(true));
  const ctaDelay = 250 + HEADING.length * WORD_DELAY + 150;

  return (
    <section className="h-hero">
      <style>{HOME_CSS}</style>

      <h1 className="h-title" aria-label={HEADING.join(' ')}>
        {HEADING.map((word, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`h-word ${word === ACCENT_WORD ? 'h-accent' : ''}`}
            style={{ animationDelay: `${250 + i * WORD_DELAY}ms` }}
          >
            {word}
          </span>
        ))}
      </h1>

      <div className="h-cta" style={{ animationDelay: `${ctaDelay}ms` }}>
        <button className="h-btn" onClick={getStarted}>
          Get started — it's free
        </button>
        <Link to="/docs" className="h-link">
          Read the docs →
        </Link>
      </div>
    </section>
  );
}

const HOME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,500&display=swap');

/* Split layout: solid left side for the text, artwork on the right */
.app.is-home .app-bg {
  background:
    linear-gradient(90deg, var(--bg) 0%, var(--bg) 38%, rgba(12, 8, 7, 0.55) 56%, rgba(12, 8, 7, 0) 78%),
    url('/hero-bg.webp') 85% center / cover no-repeat,
    var(--bg);
}

.h-hero {
  min-height: calc(100vh - 150px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 3rem 0;
}

.h-title {
  font-family: 'Inter', system-ui, sans-serif;
  font-weight: 700;
  font-size: clamp(2.2rem, 3.6vw, 3.7rem);
  text-shadow: 0 2px 18px rgba(0, 0, 0, 0.45);
  line-height: 1.05;
  letter-spacing: -0.035em;
  color: var(--text);
  white-space: nowrap;
  margin: 0;
}

.h-word {
  display: inline-block;
  margin-right: 0.24em;
  animation: h-pop 0.7s cubic-bezier(0.2, 0.9, 0.25, 1.15) backwards;
}
.h-word:last-child { margin-right: 0; }

.h-accent {
  font-family: 'Lora', Georgia, serif;
  font-style: italic;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: #f07a5c;
}

.h-cta {
  display: flex;
  align-items: center;
  gap: 1.4rem;
  margin-top: 2.6rem;
  animation: h-fade 0.6s ease-out backwards;
}

.h-btn {
  background: #e8402f;
  color: #fff;
  border: 0;
  border-radius: 9px;
  padding: 0.95rem 1.5rem;
  font: 600 1rem 'Inter', sans-serif;
  cursor: pointer;
  transition: background 0.15s, transform 0.15s;
}
.h-btn:hover { background: #d23524; transform: translateY(-1px); }

.h-link {
  color: var(--muted);
  font-size: 1rem;
  border-bottom: 1px solid currentColor;
  padding-bottom: 2px;
}
.h-link:hover { color: var(--text); text-decoration: none; }

@keyframes h-pop {
  from { opacity: 0; transform: translateY(0.5em) scale(0.94); filter: blur(8px); }
  to   { opacity: 1; transform: none; filter: none; }
}
@keyframes h-fade {
  from { opacity: 0; transform: translateY(10px); }
}

/* Phones can't fit one line – let it wrap there */
@media (max-width: 760px) {
  .app.is-home .app-bg {
    background: linear-gradient(180deg, rgba(12, 8, 7, 0.35), var(--bg) 70%), url('/hero-bg-mobile.webp') 65% top / cover no-repeat, var(--bg);
  }
  .h-title { white-space: normal; }
  .h-cta { flex-direction: column; align-items: flex-start; gap: 1rem; }
}
`;