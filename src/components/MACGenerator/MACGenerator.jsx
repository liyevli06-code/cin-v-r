import { useMemo, useRef, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeMac, formatMac, generateMac, MAC_FORMATS } from '../../utils/macUtils.js';
import useReveal from '../../hooks/useReveal.js';
import CopyButton from '../common/CopyButton.jsx';
import { downloadBlob } from '../../utils/exportUtils.js';
import './MACGenerator.css';

const randomBytes = () => {
  // Kriptoqrafik təsadüfilik mümkün olduqda istifadə olunur
  if (globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    return () => {
      globalThis.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    };
  }
  return Math.random;
};

export default function MACGenerator() {
  const { analyze, navigate } = useToolkit();
  const [cast, setCast] = useState('unicast');
  const [administration, setAdministration] = useState('universal');
  const [format, setFormat] = useState('colon');
  const [count, setCount] = useState(1);
  const [items, setItems] = useState(() => [generateMac({ cast: 'unicast', administration: 'universal' }, randomBytes())]);
  const rootRef = useRef(null);

  useReveal(rootRef, []);

  const generate = () => {
    const rnd = randomBytes();
    const n = Math.max(1, Math.min(50, Number(count) || 1));
    const seen = new Set();
    while (seen.size < n) seen.add(generateMac({ cast, administration }, rnd));
    setItems([...seen]);
  };

  const details = useMemo(() => items.map((hex) => ({ hex, a: analyzeMac(hex) })), [items]);
  const allText = items.map((h) => formatMac(h, format)).join('\n');

  const openInIntelligence = (hex) => {
    if (analyze(formatMac(hex, 'colon'))) navigate('intelligence');
  };

  return (
    <div className="gen" ref={rootRef}>
      <header data-reveal>
        <span className="chip purple">Mərhələ 2 · MAC alətləri</span>
        <h1 className="gen-title">MAC Generator</h1>
        <p className="muted">Seçilmiş xüsusiyyətlərə uyğun təsadüfi MAC ünvanı yaradır. I/G və U/L bitləri seçiminizə görə düzgün qurulur.</p>
      </header>

      <div className="card" data-reveal>
        <div className="grid grid-3">
          <fieldset className="gen-field">
            <legend className="field-label">Ötürmə növü (I/G biti)</legend>
            <label className="gen-radio"><input type="radio" name="cast" checked={cast === 'unicast'} onChange={() => setCast('unicast')} /> Unicast <small>(I/G = 0)</small></label>
            <label className="gen-radio"><input type="radio" name="cast" checked={cast === 'multicast'} onChange={() => setCast('multicast')} /> Multicast <small>(I/G = 1)</small></label>
          </fieldset>
          <fieldset className="gen-field">
            <legend className="field-label">Təyinat (U/L biti)</legend>
            <label className="gen-radio"><input type="radio" name="admin" checked={administration === 'universal'} onChange={() => setAdministration('universal')} /> Universal <small>(U/L = 0)</small></label>
            <label className="gen-radio"><input type="radio" name="admin" checked={administration === 'local'} onChange={() => setAdministration('local')} /> Locally Administered <small>(U/L = 1)</small></label>
          </fieldset>
          <div className="gen-field">
            <label className="field-label" htmlFor="gen-format">Format</label>
            <select id="gen-format" className="input" value={format} onChange={(e) => setFormat(e.target.value)}>
              {Object.entries(MAC_FORMATS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <label className="field-label" htmlFor="gen-count" style={{ marginTop: 12 }}>Say (1–50)</label>
            <input id="gen-count" className="input" type="number" min="1" max="50" value={count} onChange={(e) => setCount(e.target.value)} />
          </div>
        </div>
        <div className="gen-actions">
          <button className="btn btn-primary" onClick={generate}>MAC yarat</button>
          <CopyButton value={allText} label={items.length > 1 ? 'Hamısını kopyala' : 'Kopyala'} />
          <button className="btn btn-sm" onClick={() => downloadBlob(new Blob([allText], { type: 'text/plain;charset=utf-8' }), 'generated-mac-addresses.txt')}>TXT yüklə</button>
        </div>
        {cast === 'multicast' && (
          <div className="notice info" style={{ marginTop: 14 }}>
            <div>Multicast ünvan yalnız təyinat (destination) ünvanı kimi istifadə olunur. Cihaz interfeysinin real ünvanı və ya source MAC ola bilməz.</div>
          </div>
        )}
      </div>

      <div className="card" data-reveal>
        <div className="card-title">Yaradılmış ünvanlar ({items.length})</div>
        <div className="gen-list">
          {details.map(({ hex, a }) => (
            <div className="gen-item" key={hex}>
              <div className="gen-mac mono">{formatMac(hex, format)}</div>
              <div className="gen-chips">
                <span className={`chip ${a.cast === 'unicast' ? 'ok' : 'info'}`}>{a.castLabel}</span>
                <span className={`chip ${a.administration === 'universal' ? 'ok' : 'purple'}`}>{a.administration === 'universal' ? 'Universal' : 'Locally Administered'}</span>
                <span className="chip mono">I/G {a.igBit} · U/L {a.ulBit}</span>
              </div>
              <div className="gen-btns">
                <CopyButton value={formatMac(hex, format)} />
                <button className="btn btn-sm" onClick={() => openInIntelligence(hex)}>Intelligence-də analiz et</button>
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>
          Ünvanlar təsadüfi yaradılır, heç bir istehsalçıya aid deyil və real cihazın MAC ünvanını dəyişmir. Test, öyrənmə və simulyasiya üçündür. Universal seçimdə təsadüfi OUI IEEE bazasında qeydiyyatlı olmaya bilər.
        </p>
      </div>
    </div>
  );
}
