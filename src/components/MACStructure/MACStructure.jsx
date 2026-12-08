import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../../lib/gsap.js';
import { analyzeMac, parseMac } from '../../utils/macUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import MacField from '../common/MacField.jsx';
import BitStrip from '../MACIntelligence/BitStrip.jsx';
import './MACStructure.css';

const STAGES = [
  { id: 'all', title: '48 bit = 6 bayt', text: 'MAC ünvanı 48 bitdən, yəni 6 baytdan ibarətdir. Hər bayt 2 hex rəqəmlə yazılır.' },
  { id: 'oui', title: 'OUI (ilk 24 bit)', text: 'İlk 3 bayt OUI-dir: IEEE tərəfindən istehsalçıya verilən identifikator. Cihazın kim tərəfindən hazırlandığını göstərir.' },
  { id: 'nic', title: 'Cihaz identifikatoru (son 24 bit)', text: 'Son 3 bayt istehsalçının özünün təyin etdiyi hissədir: hər cihaz/interfeys üçün fərqli olmalıdır.' },
  { id: 'ig', title: 'I/G biti', text: '1-ci baytın ən az əhəmiyyətli biti. 0 = unicast (tək cihaz), 1 = multicast/broadcast (qrup).' },
  { id: 'ul', title: 'U/L biti', text: '1-ci baytın sağdan ikinci biti. 0 = qlobal (IEEE təyinatlı), 1 = lokal təyin olunmuş ünvan.' },
];

export default function MACStructure() {
  const [value, setValue] = useState('3C:5A:B4:12:34:56');
  const parsed = parseMac(value);
  const hex = parsed.valid ? parsed.hex : '3C5AB4123456';
  const a = analyzeMac(hex);
  const [stage, setStage] = useState(null);
  const [playing, setPlaying] = useState(false);
  const rootRef = useRef(null);
  const tlRef = useRef(null);

  useEffect(() => () => tlRef.current?.kill(), []);

  const stop = () => {
    tlRef.current?.kill();
    tlRef.current = null;
    setPlaying(false);
  };

  const play = () => {
    stop();
    if (prefersReducedMotion()) {
      setStage(STAGES.length - 1);
      return;
    }
    setPlaying(true);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => setPlaying(false) });
      STAGES.forEach((s, i) => {
        tl.call(() => setStage(i), null, i * 2.6);
        const sel = s.id === 'oui' ? '.bitstrip-byte.oui' : s.id === 'nic' ? '.bitstrip-byte.nic' : s.id === 'ig' ? '.bit:nth-child(8)' : s.id === 'ul' ? '.bit:nth-child(7)' : '.bitstrip-byte';
        const targets = s.id === 'ig' || s.id === 'ul' ? `.bitstrip-byte:first-child ${sel}` : sel;
        tl.fromTo(targets, { scale: 1 }, { scale: 1.12, duration: 0.45, yoyo: true, repeat: 3, ease: 'power1.inOut', stagger: 0.04 }, i * 2.6);
      });
      tlRef.current = tl;
    }, rootRef);
    tlRef.current.ctx = ctx;
  };

  const flip = (i) => {
    const bits = a.binary.split('');
    bits[i] = bits[i] === '1' ? '0' : '1';
    const next = [];
    for (let b = 0; b < 6; b++) next.push(parseInt(bits.slice(b * 8, b * 8 + 8).join(''), 2).toString(16).padStart(2, '0').toUpperCase());
    setValue(next.join(':'));
  };

  const cur = stage === null ? null : STAGES[stage];

  return (
    <ToolPage title="MAC Structure" phase="Mərhələ 2 · MAC alətləri" description="48 bitlik MAC quruluşunu vizual öyrədir: OUI və cihaz identifikatoru, I/G və U/L bitləri. Hər bitə klikləyin, izahını oxuyun və biti çevirərək ünvanın necə dəyişdiyini görün.">
      <MacField id="st-mac" value={value} onChange={(v) => { setValue(v); }} issues={value.trim() && !parsed.valid ? parsed.issues : []} examples={[['3C:5A:B4:12:34:56', 'Universal unicast'], ['02:00:00:00:00:01', 'Lokal'], ['01:00:5E:00:00:FB', 'Multicast']]} />

      <div className="card" ref={rootRef}>
        <div className="tool-row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <div className="card-title" style={{ margin: 0 }}>Interaktiv quruluş</div>
          <div className="tool-row">
            <button className="btn btn-primary btn-sm" onClick={play} disabled={playing}>{playing ? 'Oynadılır…' : '▶ Animasiyalı izah'}</button>
            {stage !== null && <button className="btn btn-sm" onClick={() => { stop(); setStage(null); }}>Sıfırla</button>}
          </div>
        </div>
        <div className={`struct-stage ${cur ? `focus-${cur.id}` : ''}`}>
          <BitStrip hex={hex} onFlip={flip} />
        </div>
        <div className="struct-caption" aria-live="polite">
          {cur ? (
            <>
              <div className="struct-step">Addım {stage + 1}/{STAGES.length}</div>
              <b>{cur.title}</b>
              <p className="muted">{cur.text}</p>
            </>
          ) : (
            <p className="muted">«Animasiyalı izah» düyməsi quruluşu addım-addım göstərir. Bitə klikləməklə də öyrənə bilərsiniz.</p>
          )}
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card">
          <div className="card-title">Cari ünvan</div>
          <div className="big-value mono" style={{ fontSize: 20 }}>{a.formats.colon}</div>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>OUI</dt>
            <dd className="mono">{a.oui}</dd>
            <dt>NIC</dt>
            <dd className="mono">{a.nic}</dd>
          </dl>
        </div>
        <div className="card">
          <div className="card-title">I/G biti = {a.igBit}</div>
          <span className={`chip ${a.cast === 'unicast' ? 'ok' : 'info'}`}>{a.castLabel}</span>
          <p className="muted" style={{ marginTop: 10, fontSize: 13.5 }}>1-ci bayt {a.firstByte} = {a.firstByteBinary}₂. Ən sağdakı bit I/G-dir.</p>
        </div>
        <div className="card">
          <div className="card-title">U/L biti = {a.ulBit}</div>
          <span className={`chip ${a.administration === 'universal' ? 'ok' : 'purple'}`}>{a.administration === 'universal' ? 'Universal' : 'Locally Administered'}</span>
          <p className="muted" style={{ marginTop: 10, fontSize: 13.5 }}>Sağdan ikinci bit U/L-dir. Biti çevirib ünvanın necə dəyişdiyinə baxın.</p>
        </div>
      </div>
    </ToolPage>
  );
}
