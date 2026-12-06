import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';

export function Logo({ size = 40 }) {
  const blade = 'M32 8C46 10 54 22 50 34 47 26 40 21 32 21c-5 0-9 2-12 5C21 16 26 9 32 8z';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id="omniGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffc067" />
          <stop offset=".5" stopColor="#ff3b30" />
          <stop offset="1" stopColor="#9b0d0d" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="rgba(20,4,4,.6)" stroke="url(#omniGrad)" strokeWidth="2.5" />
      <g fill="url(#omniGrad)">
        {[0, 120, 240].map((r) => (
          <path key={r} d={blade} transform={`rotate(${r} 32 32)`} />
        ))}
      </g>
      <circle cx="32" cy="32" r="6" fill="#160606" stroke="url(#omniGrad)" strokeWidth="2" />
    </svg>
  );
}

export function CopyButton({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <button type="button" className="btn btn-sm btn-ghost" onClick={copy} aria-label={label}>
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? 'Copied' : label}
    </button>
  );
}

export function CodeBlock({ code, lang }) {
  return (
    <div className="code-block">
      <div className="code-head">
        <span>{lang}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal panel ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          {onClose && (
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export function SecretBox({ value }) {
  return (
    <div className="secret-box">
      <code>{value}</code>
      <CopyButton text={value} />
    </div>
  );
}

export function ProviderBadge({ provider }) {
  return <span className={`pbadge pbadge-${provider}`}>{provider}</span>;
}

export function Spinner() {
  return <span className="spinner" aria-label="Loading" />;
}
