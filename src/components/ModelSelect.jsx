import { MODELS, PROVIDERS, PROVIDER_IDS } from '../../shared/catalog.js';

/** <select> of models grouped by provider. `connected` = Set of provider ids with keys. */
export default function ModelSelect({ value, onChange, connected, includeAuto = true, ...rest }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {includeAuto && <option value="auto">⚡ Auto (best available)</option>}
      {PROVIDER_IDS.map((p) => (
        <optgroup key={p} label={`${PROVIDERS[p].label}${connected && !connected.has(p) ? ' – not connected' : ''}`}>
          {MODELS.filter((m) => m.provider === p).map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
