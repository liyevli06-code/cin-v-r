import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { LESSONS } from '../../data/lessons.js';
import { analyzeMac, parseMac } from '../../utils/macUtils.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import { defaultTopology, newState, runTraffic } from '../../utils/netEngine.js';
import { buildFieldMap } from '../../utils/fieldMap.js';
import { parseEthernetFrame, SAMPLE_FRAMES } from '../../utils/frameUtils.js';
import useStepPlayer from '../../hooks/useStepPlayer.js';
import BitStrip from '../MACIntelligence/BitStrip.jsx';
import HexView from '../common/HexView.jsx';
import StepList from '../common/StepList.jsx';
import ToolPage from '../common/ToolPage.jsx';
import './LearningMode.css';

const KEY = 'mac-toolkit.learning.v1';
const readProgress = () => {
  try { const p = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(p) ? p.filter((x) => typeof x === 'string') : []; } catch { return []; }
};

function BitsDemo() {
  const [v, setV] = useState('3C:5A:B4:12:34:56');
  const p = parseMac(v);
  const flip = (i) => {
    if (!p.valid) return;
    const bits = analyzeMac(p.hex).binary.split('');
    bits[i] = bits[i] === '1' ? '0' : '1';
    const out = [];
    for (let b = 0; b < 6; b++) out.push(parseInt(bits.slice(b * 8, b * 8 + 8).join(''), 2).toString(16).padStart(2, '0').toUpperCase());
    setV(out.join(':'));
  };
  return (
    <div>
      <input className="input mono" style={{ maxWidth: 300 }} value={v} onChange={(e) => setV(e.target.value)} aria-label="MAC ünvanı" />
      {p.valid ? <div style={{ marginTop: 14 }}><BitStrip hex={p.hex} onFlip={flip} /></div> : <p className="notice error" style={{ marginTop: 10 }}>{p.issues[0].message}</p>}
    </div>
  );
}

function IgUlDemo() {
  const [ig, setIg] = useState(0);
  const [ul, setUl] = useState(0);
  const byte = (ul << 1) | ig;
  return (
    <div>
      <div className="tool-row">
        <button className={`btn ${ig ? 'btn-primary' : ''}`} aria-pressed={!!ig} onClick={() => setIg(ig ^ 1)}>I/G = {ig}</button>
        <button className={`btn ${ul ? 'btn-primary' : ''}`} aria-pressed={!!ul} onClick={() => setUl(ul ^ 1)}>U/L = {ul}</button>
      </div>
      <p style={{ marginTop: 12 }}>İlk bayt (digər bitlər 0): <b className="mono">{byte.toString(2).padStart(8, '0')}</b> = <b className="mono">0x{byte.toString(16).padStart(2, '0').toUpperCase()}</b></p>
      <p>{ig ? 'Qrup ünvanı (multicast/broadcast)' : 'Unicast (tək cihaz)'} · {ul ? 'Lokal təyin olunmuş' : 'Universal (IEEE OUI əsaslı)'}</p>
    </div>
  );
}

function OuiDemo() {
  const { db } = useToolkit();
  const [v, setV] = useState('3C5AB4');
  const hex = v.replace(/[^0-9a-f]/gi, '').toUpperCase();
  const r = hex.length >= 6 && db ? lookupOui(hex.padEnd(12, '0'), db) : null;
  return (
    <div>
      <input className="input mono" style={{ maxWidth: 240 }} value={v} onChange={(e) => setV(e.target.value)} aria-label="OUI prefiksi" maxLength={17} />
      <p style={{ marginTop: 12 }}>
        {!db ? 'OUI bazası yüklənir…' : !r ? 'Ən azı 6 hex simvol daxil edin.' : r.found ? <>İstehsalçı: <b>{r.name}</b> <span className="muted">(IEEE, {r.registry})</span></> : r.status === 'locally-administered' ? 'Lokal ünvan: OUI axtarışı tətbiq olunmur.' : 'Bu prefiks bazada tapılmadı: Naməlum.'}
      </p>
    </div>
  );
}

function SimDemo({ mode, src, dst, label }) {
  const topo = useMemo(() => defaultTopology(), []);
  const [steps, setSteps] = useState([]);
  const [state, setState] = useState(newState);
  const player = useStepPlayer(steps.length, { interval: 1500 });
  const run = () => {
    const r = runTraffic(topo, state, { mode, src, dst });
    setSteps(r.steps);
    setState(r.state);
    player.reset();
  };
  const t = steps[player.index]?.snap?.macTables?.sw1 || [];
  return (
    <div>
      <div className="tool-row"><button className="btn btn-primary" onClick={run}>{label}</button><button className="btn" onClick={() => { setState(newState()); setSteps([]); player.reset(); }}>Sıfırla</button><span className="chip simulation">SİMULYASİYA</span></div>
      <div style={{ marginTop: 12 }}><StepList steps={steps} player={player} emptyText={`«${label}» düyməsini basın.`} /></div>
      {mode !== 'arp' && player.index >= 0 && <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Switch cədvəli: {t.length ? t.map((e) => `${e.mac.match(/../g).join(':')} → ${e.port}`).join(' · ') : 'boş'}</p>}
    </div>
  );
}

function FrameDemo() {
  const bytes = useMemo(() => Uint8Array.from(SAMPLE_FRAMES[0].build()), []);
  const parsed = useMemo(() => parseEthernetFrame(bytes), [bytes]);
  const fields = useMemo(() => buildFieldMap(Array.from(bytes), parsed), [bytes, parsed]);
  const [sel, setSel] = useState(null);
  const f = fields.find((x) => x.id === sel);
  return (
    <div>
      <HexView bytes={Array.from(bytes)} fields={fields} selectedId={sel} onSelect={setSel} />
      {f ? <div className="field-detail"><b>{f.label}</b> · <span className="mono">{f.value}</span><div className="muted" style={{ marginTop: 4 }}>{f.explain}</div></div> : <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Rəngli hissələrə klikləyin.</p>}
    </div>
  );
}

const DEMOS = {
  bits: () => <BitsDemo />,
  igul: () => <IgUlDemo />,
  oui: () => <OuiDemo />,
  switch: () => <SimDemo mode="ping" src="pc1" dst="pc2" label="PC1 → PC2 ping" />,
  arp: () => <SimDemo mode="arp" src="pc1" dst="pc3" label="ARP-ı işlət" />,
  frame: () => <FrameDemo />,
};

function Task({ task, onDone }) {
  const [picked, setPicked] = useState(null);
  return (
    <div className="lm-task">
      <div className="card-title">Tapşırıq</div>
      <p><b>{task.q}</b></p>
      <div className="kt-opts">
        {task.options.map((o, k) => (
          <button key={o} className={`kt-opt ${picked !== null ? (k === task.correct ? 'right' : k === picked ? 'wrong' : '') : ''}`} onClick={() => { setPicked(k); if (k === task.correct) onDone(); }} disabled={picked === task.correct}>{o}</button>
        ))}
      </div>
      {picked !== null && <div className={`notice ${picked === task.correct ? 'ok' : 'error'}`} style={{ marginTop: 12 }} role="status"><div>{picked === task.correct ? 'Düzgündür! ' : 'Yenidən cəhd edin. '}{picked === task.correct && task.explain}</div></div>}
    </div>
  );
}

export default function LearningMode() {
  const [done, setDone] = useState(readProgress);
  const [idx, setIdx] = useState(0);
  const lesson = LESSONS[idx];
  const mark = (id) => setDone((d) => {
    if (d.includes(id)) return d;
    const n = [...d, id];
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  });
  const resetProgress = () => { setDone([]); try { localStorage.removeItem(KEY); } catch { /* ignore */ } };

  return (
    <ToolPage title="Learning Mode" phase="Mərhələ 5 · Öyrənmə" description="Sıfırdan başlayaraq MAC ünvanı, I/G və U/L bitləri, OUI, switch öyrənməsi, ARP və Ethernet frame mövzularını interaktiv nümunələrlə öyrənin. Hər dərsin sonunda qısa tapşırıq var.">
      <div className="card">
        <div className="tool-row" style={{ justifyContent: 'space-between' }}>
          <span>Tamamlanıb: <b>{done.length} / {LESSONS.length}</b></span>
          <button className="btn btn-sm" onClick={resetProgress} disabled={!done.length}>Irəliləyişi sıfırla</button>
        </div>
        <div className="kt-bar"><span style={{ width: `${(done.length / LESSONS.length) * 100}%` }} /></div>
        <div className="tool-row" role="tablist">
          {LESSONS.map((l, k) => <button key={l.id} role="tab" aria-selected={idx === k} className={`btn btn-sm ${idx === k ? 'btn-primary' : ''}`} onClick={() => setIdx(k)}>{done.includes(l.id) ? '✓ ' : ''}{l.title}</button>)}
        </div>
      </div>
      <div className="card" key={lesson.id}>
        <h2 className="lm-title">{lesson.title}</h2>
        {lesson.body.map((p) => <p key={p} className="lm-p">{p}</p>)}
        <div className="lm-demo">{DEMOS[lesson.demo]()}</div>
        <Task key={lesson.id} task={lesson.task} onDone={() => mark(lesson.id)} />
        <div className="tool-row" style={{ marginTop: 18, justifyContent: 'space-between' }}>
          <button className="btn" onClick={() => setIdx(idx - 1)} disabled={idx === 0}>◀ Əvvəlki dərs</button>
          <button className="btn btn-primary" onClick={() => setIdx(idx + 1)} disabled={idx === LESSONS.length - 1}>Növbəti dərs ▶</button>
        </div>
      </div>
    </ToolPage>
  );
}
