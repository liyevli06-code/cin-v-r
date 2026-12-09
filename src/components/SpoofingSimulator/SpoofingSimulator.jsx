import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { generateMac, parseMac } from '../../utils/macUtils.js';
import { defaultTopology, fmtMac, newState, setInterfaceMac, validateTopology } from '../../utils/netEngine.js';
import ToolPage from '../common/ToolPage.jsx';
import TrafficLab from '../common/TrafficLab.jsx';
import './SpoofingSimulator.css';

export default function SpoofingSimulator() {
  const { addEvents } = useToolkit();
  const [topo, setTopo] = useState(defaultTopology);
  const [state, setState] = useState(newState);
  const [resetKey, setResetKey] = useState(0);
  const [devId, setDevId] = useState('pc3');
  const [newMac, setNewMac] = useState('');
  const [err, setErr] = useState(null);
  const [history, setHistory] = useState([]);

  const pcs = topo.devices.filter((d) => d.type === 'pc');
  const dev = topo.devices.find((d) => d.id === devId);
  const original = useMemo(() => Object.fromEntries(defaultTopology().devices.filter((d) => d.type === 'pc').map((d) => [d.id, d.interfaces[0].mac])), []);
  const dupWarnings = validateTopology(topo).filter((p) => p.text.startsWith('Təkrarlanan MAC'));

  const apply = () => {
    const m = parseMac(newMac);
    if (!m.valid) return setErr(m.issues[0].message);
    if (parseInt(m.hex.slice(0, 2), 16) & 1) return setErr('Multicast/broadcast MAC (I/G biti 1) interfeys ünvanı ola bilməz. Unicast ünvan daxil edin.');
    const before = dev.interfaces[0].mac;
    if (m.hex === before) return setErr('Yeni MAC mövcud ünvanla eynidir.');
    setErr(null);
    setTopo((t) => setInterfaceMac(t, dev.id, dev.interfaces[0].name, m.hex));
    const entry = { time: new Date().toLocaleTimeString('az'), name: dev.name, from: before, to: m.hex };
    setHistory((h) => [entry, ...h].slice(0, 30));
    addEvents('Spoofing Simulator', [{ kind: 'mac-change', text: `${dev.name} interfeysinin VİRTUAL MAC-ı dəyişdirildi: ${fmtMac(before)} → ${fmtMac(m.hex)}.` }]);
  };

  const reset = () => {
    setTopo(defaultTopology());
    setState(newState());
    setHistory([]);
    setErr(null);
    setNewMac('');
    setResetKey((k) => k + 1);
  };

  return (
    <ToolPage title="Spoofing Simulator" phase="Mərhələ 4 · Şəbəkə laboratoriyası" description="Təhsil məqsədli, tam virtual simulyasiya: bir cihazın MAC ünvanı dəyişdikdə switch-in MAC Address Table-ı necə reaksiya verir və Port Security bunu necə dayandırır. Real şəbəkəyə heç bir təsir yoxdur.">
      <div className="notice info"><div><b>Necə sınamaq olar?</b>
        <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
          <li>Aşağıda PC2 → PC1 ping göndərin: switch PC1-in MAC-ını Fa0/1 portunda öyrənir.</li>
          <li>PC3 üçün MAC-ı PC1-in MAC-ı (<span className="mono">{fmtMac(original.pc1)}</span>) ilə əvəz edin («PC1-in MAC-ını götür»).</li>
          <li>PC3 → PC2 ping göndərin: switch həmin MAC-ı indi Fa0/3 portunda görür (MAC move). Port Security yandırılıbsa, frame bloklanır.</li>
        </ol></div></div>

      <div className="card">
        <div className="card-title">Virtual MAC dəyişdirmə <span className="chip simulation">SİMULYASİYA</span></div>
        <div className="grid grid-3">
          <div><label className="field-label" htmlFor="sp-dev">Cihaz</label>
            <select id="sp-dev" className="input" value={devId} onChange={(e) => { setDevId(e.target.value); setErr(null); }}>{pcs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <div><label className="field-label">Cari MAC</label><div className="input mono sp-cur">{dev ? fmtMac(dev.interfaces[0].mac) : '—'}</div></div>
          <div><label className="field-label" htmlFor="sp-new">Yeni MAC</label><input id="sp-new" className="input mono" value={newMac} onChange={(e) => setNewMac(e.target.value)} placeholder="02:00:00:AA:00:01" /></div>
        </div>
        <div className="tool-row" style={{ marginTop: 12 }}>
          <button className="btn btn-primary" onClick={apply}>MAC-ı dəyiş</button>
          <button className="btn btn-sm" onClick={() => setNewMac(fmtMac(original.pc1))}>PC1-in MAC-ını götür</button>
          <button className="btn btn-sm" onClick={() => setNewMac(fmtMac(generateMac({ cast: 'unicast', administration: 'local' })))}>Təsadüfi lokal MAC</button>
          <button className="btn btn-sm" onClick={reset}>Hamısını sıfırla</button>
        </div>
        {err && <div className="notice error" style={{ marginTop: 12 }} role="alert"><div>{err}</div></div>}
        {dupWarnings.map((w) => <div key={w.text} className="notice warn" style={{ marginTop: 12 }}><div>{w.text}</div></div>)}
      </div>

      <div className="card">
        <div className="card-title">Əvvəl / sonra</div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Cihaz</th><th>Əvvəlki (orijinal) MAC</th><th>İndiki MAC</th><th>Status</th></tr></thead>
            <tbody>{pcs.map((d) => {
              const cur = d.interfaces[0].mac;
              return <tr key={d.id}><td>{d.name}</td><td className="mono">{fmtMac(original[d.id])}</td><td className="mono">{fmtMac(cur)}</td><td>{cur === original[d.id] ? 'Dəyişməyib' : <span className="chip warn">Dəyişdirilib</span>}</td></tr>;
            })}</tbody>
          </table>
        </div>
        {history.length > 0 && (
          <>
            <div className="card-title" style={{ marginTop: 16 }}>Dəyişiklik tarixçəsi</div>
            <ul className="sp-hist">{history.map((h, i) => <li key={i}><span className="muted">{h.time}</span> · {h.name}: <span className="mono">{fmtMac(h.from)}</span> → <span className="mono">{fmtMac(h.to)}</span></li>)}</ul>
          </>
        )}
      </div>

      <TrafficLab topo={topo} state={state} setState={setState} source="Spoofing Simulator" resetKey={resetKey} />

      <div className="card">
        <div className="card-title">Real həyatda nə üçün vacibdir?</div>
        <p>MAC ünvanı proqram səviyyəsində dəyişdirilə bilər, çünki switch yalnız frame-dəki source MAC-a baxır və onun doğruluğunu yoxlamır. Buna görə identifikasiya üçün tək MAC-a güvənmək olmaz. Qorunma üsulları: Port Security (porta icazəli MAC sayı/sabit MAC), 802.1X autentifikasiyası, DHCP Snooping və Dynamic ARP Inspection. Bu səhifə yalnız anlamaq üçündür; real şəbəkədə icazəsiz MAC dəyişdirmək qanunsuz və ya qaydaları pozan hərəkət ola bilər.</p>
      </div>
    </ToolPage>
  );
}
