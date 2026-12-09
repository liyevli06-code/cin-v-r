import { useEffect, useMemo, useRef, useState } from 'react';
import { connectDevices, createDevice, defaultTopology, fmtMac, isValidIp, newState, removeDevice, removeLink, sanitizeTopology, validateTopology } from '../../utils/netEngine.js';
import { parseMac } from '../../utils/macUtils.js';
import { downloadBlob } from '../../utils/exportUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import TrafficLab from '../common/TrafficLab.jsx';
import './TopologyBuilder.css';

const KEY = 'mactoolkit.topology.v1';
const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const r = sanitizeTopology(JSON.parse(raw));
      if (r.topo) return r.topo;
    }
  } catch { /* localStorage əlçatmaz ola bilər */ }
  return defaultTopology();
};

function DeviceEditor({ dev, onApply, onDelete }) {
  const [name, setName] = useState(dev.name);
  const [ifs, setIfs] = useState(() => dev.interfaces.map((i) => ({ ...i, mac: fmtMac(i.mac) })));
  const [gw, setGw] = useState(dev.gateway || '');
  const [errs, setErrs] = useState([]);

  const apply = () => {
    const e = [];
    if (!name.trim()) e.push('Ad boş ola bilməz.');
    const out = ifs.map((i) => {
      const m = parseMac(i.mac);
      if (!m.valid) e.push(`${i.name} MAC: ${m.issues[0].message}`);
      else if (parseInt(m.hex.slice(0, 2), 16) & 1) e.push(`${i.name}: multicast/broadcast MAC (I/G=1) interfeys ünvanı ola bilməz.`);
      if (!isValidIp(i.ip)) e.push(`${i.name}: IP düzgün deyil.`);
      const p = Number(i.prefix);
      if (!Number.isInteger(p) || p < 0 || p > 32) e.push(`${i.name}: prefiks 0–32 olmalıdır.`);
      return { ...i, mac: m.hex || i.mac, prefix: p };
    });
    if (dev.type === 'pc' && gw.trim() && !isValidIp(gw)) e.push('Gateway düzgün IP deyil.');
    setErrs(e);
    if (!e.length) onApply({ name: name.trim(), interfaces: out, gateway: dev.type === 'pc' ? gw.trim() : undefined });
  };

  return (
    <div className="card">
      <div className="card-title">Xassələr: {dev.name} ({dev.type === 'pc' ? 'Kompüter' : dev.type === 'switch' ? 'Switch' : 'Router'})</div>
      <div className="grid grid-3">
        <div><label className="field-label" htmlFor="ed-name">Ad</label><input id="ed-name" className="input" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} /></div>
        {dev.type === 'pc' && <div><label className="field-label" htmlFor="ed-gw">Default gateway</label><input id="ed-gw" className="input mono" value={gw} onChange={(e) => setGw(e.target.value)} placeholder="boş = yoxdur" /></div>}
      </div>
      {ifs.map((i, k) => (
        <div key={i.name} className="grid grid-3" style={{ marginTop: 12 }}>
          <div><label className="field-label" htmlFor={`ed-mac${k}`}>{i.name} · MAC</label><input id={`ed-mac${k}`} className="input mono" value={i.mac} onChange={(e) => setIfs(ifs.map((x, n) => (n === k ? { ...x, mac: e.target.value } : x)))} /></div>
          <div><label className="field-label" htmlFor={`ed-ip${k}`}>{i.name} · IP</label><input id={`ed-ip${k}`} className="input mono" value={i.ip} onChange={(e) => setIfs(ifs.map((x, n) => (n === k ? { ...x, ip: e.target.value } : x)))} /></div>
          <div><label className="field-label" htmlFor={`ed-pf${k}`}>Prefiks (/)</label><input id={`ed-pf${k}`} className="input mono" value={i.prefix} onChange={(e) => setIfs(ifs.map((x, n) => (n === k ? { ...x, prefix: e.target.value } : x)))} /></div>
        </div>
      ))}
      {dev.type === 'switch' && <p className="muted" style={{ marginTop: 10, fontSize: 14 }}>Switch-in portları kabel qoşulduqca avtomatik yaranır; switch interfeys MAC-ı simulyasiyada istifadə olunmur.</p>}
      {errs.length > 0 && <div className="notice error" style={{ marginTop: 12 }} role="alert"><ul>{errs.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <div className="tool-row" style={{ marginTop: 14 }}>
        <button className="btn btn-primary" onClick={apply}>Tətbiq et</button>
        <button className="btn" onClick={onDelete}>Cihazı sil</button>
      </div>
    </div>
  );
}

export default function TopologyBuilder() {
  const [topo, setTopo] = useState(load);
  const [state, setState] = useState(newState);
  const [resetKey, setResetKey] = useState(0);
  const [mode, setMode] = useState('select');
  const [selected, setSelected] = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(topo)); } catch { /* ignore */ }
  }, [topo]);

  const structural = (next, text) => {
    setTopo(next);
    setState((s) => ({ ...newState(), portSecurity: s.portSecurity }));
    setResetKey((k) => k + 1);
    if (text) setMsg({ kind: 'ok', text });
  };

  const add = (type) => {
    if (topo.devices.length >= 20) return setMsg({ kind: 'error', text: 'Maksimum 20 cihaz əlavə etmək olar.' });
    const d = createDevice(topo, type, 120 + Math.random() * 560, 90 + Math.random() * 240);
    structural({ ...topo, devices: [...topo.devices, d] }, `${d.name} əlavə olundu. Sürüşdürərək yerini dəyişin.`);
    setSelected(d.id);
  };

  const onSelect = (id) => {
    if (mode === 'connect') {
      if (!connectFrom) {
        setConnectFrom(id);
        return setMsg({ kind: 'info', text: 'İndi ikinci cihazı seçin.' });
      }
      const r = connectDevices(topo, connectFrom, id);
      setConnectFrom(null);
      if (r.error) return setMsg({ kind: 'error', text: r.error });
      return structural(r.topo, `Birləşdirildi: ${r.link}`);
    }
    setSelected(id);
  };

  const onLinkClick = (id) => {
    if (mode !== 'cut') return;
    structural(removeLink(topo, id), 'Kabel silindi.');
  };

  const sel = topo.devices.find((d) => d.id === selected) || null;
  const delDevice = () => {
    structural(removeDevice(topo, sel.id), `${sel.name} silindi.`);
    setSelected(null);
  };
  const applyDevice = (patch) => {
    structural({ ...topo, devices: topo.devices.map((d) => (d.id === sel.id ? { ...d, ...patch } : d)) }, 'Dəyişikliklər tətbiq olundu.');
  };
  const reset = () => {
    structural(defaultTopology(), 'Standart topologiya bərpa olundu.');
    setSelected(null);
    setConnectFrom(null);
  };
  const exportJson = () => downloadBlob(new Blob([JSON.stringify({ format: 'mac-toolkit-topology', version: 1, ...topo }, null, 2)], { type: 'application/json' }), 'topologiya.json');
  const importJson = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 500_000) return setMsg({ kind: 'error', text: 'Fayl çox böyükdür (maks. 500 KB).' });
    try {
      const r = sanitizeTopology(JSON.parse(await f.text()));
      if (r.error) return setMsg({ kind: 'error', text: r.error });
      structural(r.topo, `${f.name} yükləndi.`);
      setSelected(null);
    } catch {
      setMsg({ kind: 'error', text: 'Fayl düzgün JSON deyil.' });
    }
  };

  const problems = useMemo(() => validateTopology(topo), [topo]);
  const setModeSafe = (m) => { setMode(m); setConnectFrom(null); };

  const toolbar = (
    <div className="tb-toolbar">
      <div className="tool-row">
        <span className="muted" style={{ fontSize: 13 }}>Əlavə et:</span>
        <button className="btn btn-sm" onClick={() => add('pc')}>＋ Kompüter</button>
        <button className="btn btn-sm" onClick={() => add('switch')}>＋ Switch</button>
        <button className="btn btn-sm" onClick={() => add('router')}>＋ Router</button>
        <span className="muted" style={{ fontSize: 13, marginLeft: 10 }}>Rejim:</span>
        {[['select', 'Seç / sürüşdür'], ['connect', 'Kabel çək'], ['cut', 'Kabeli sil']].map(([m, l]) => (
          <button key={m} className={`btn btn-sm ${mode === m ? 'btn-primary' : ''}`} aria-pressed={mode === m} onClick={() => setModeSafe(m)}>{l}</button>
        ))}
      </div>
      <div className="tool-row" style={{ marginTop: 10 }}>
        <button className="btn btn-sm" onClick={exportJson}>JSON ixrac</button>
        <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>JSON idxal</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importJson} aria-label="Topologiya faylı seç" />
        <button className="btn btn-sm" onClick={reset}>Standarta qaytar</button>
        <span className="muted" style={{ fontSize: 13 }}>Avtomatik olaraq bu brauzerdə saxlanılır.</span>
      </div>
      {msg && <div className={`notice ${msg.kind}`} style={{ marginTop: 10 }} role="status"><div>{msg.text}</div></div>}
    </div>
  );

  return (
    <ToolPage title="Topology Builder" phase="Mərhələ 4 · Şəbəkə laboratoriyası" description="Öz virtual şəbəkənizi qurun: kompüter, switch və router əlavə edin, kabel çəkin, MAC/IP/gateway dəyişin, cihazları sürüşdürün və trafik göndərərək nəticəni addım-addım izləyin. Hamısı simulyasiyadır.">
      <div className="card">{toolbar}</div>
      <TrafficLab
        topo={topo}
        state={state}
        setState={setState}
        source="Topology Builder"
        resetKey={resetKey}
        canvasProps={{ selectedId: selected, connectFrom, onSelect, onLinkClick: mode === 'cut' ? onLinkClick : undefined, onMove: (id, x, y) => setTopo((t) => ({ ...t, devices: t.devices.map((d) => (d.id === id ? { ...d, x, y } : d)) })) }}
      />
      {sel && <DeviceEditor key={sel.id + JSON.stringify(sel.interfaces)} dev={sel} onApply={applyDevice} onDelete={delDevice} />}
      <div className="card">
        <div className="card-title">Topologiya yoxlaması</div>
        {problems.length === 0 ? <p className="muted">Problem aşkarlanmadı.</p> : (
          <ul className="tb-problems">{problems.map((p) => <li key={p.text} className={`sev-${p.severity}`}>{p.text}</li>)}</ul>
        )}
      </div>
    </ToolPage>
  );
}
