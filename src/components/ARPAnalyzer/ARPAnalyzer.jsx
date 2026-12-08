import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { buildArpPacket, buildEthernetFrame, bytesToHex, parseEthernetFrame, parseHexInput, SAMPLE_FRAMES } from '../../utils/frameUtils.js';
import { isValidIp } from '../../utils/netEngine.js';
import { parseMac } from '../../utils/macUtils.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import { findNetworkAnomalies, parseArpTable, SAMPLE_ARP } from '../../utils/networkUtils.js';
import { defaultTopology, newState, runTraffic, stepsToEvents, fmtMac } from '../../utils/netEngine.js';
import useStepPlayer from '../../hooks/useStepPlayer.js';
import ToolPage from '../common/ToolPage.jsx';
import StepList from '../common/StepList.jsx';
import './ARPAnalyzer.css';

const KIND_TEXT = {
  request: 'ARP Request: göndərən hədəf IP-nin MAC ünvanını soruşur. Frame broadcast (FF:FF:FF:FF:FF:FF) ünvanına göndərilir, çünki hədəfin MAC-ı hələ məlum deyil. Target MAC sahəsi sıfırlarla doldurulur.',
  reply: 'ARP Reply: IP-nin sahibi öz MAC ünvanını bildirir. Cavab yalnız sorğunu göndərənə unicast olaraq qaytarılır.',
  gratuitous: 'Gratuitous ARP: cihaz öz IP↔MAC əlaqəsini könüllü elan edir (Sender IP = Target IP). IP konflikti yoxlaması və ya failover zamanı ARP cache-ləri yeniləmək üçün istifadə olunur.',
  probe: 'ARP Probe: cihaz IP-ni istifadə etməzdən əvvəl bu IP-nin artıq kimsə tərəfindən istifadə olunub-olunmadığını yoxlayır (Sender IP 0.0.0.0).',
  other: 'Standart olmayan ARP əməliyyatı.',
};

const vendor = (mac, db) => {
  if (!db || !mac) return null;
  const r = lookupOui(mac.replace(/:/g, ''), db);
  return r.found ? r.name : r.status === 'locally-administered' ? 'lokal ünvan' : null;
};

function Analyze() {
  const { db } = useToolkit();
  const [hex, setHex] = useState(bytesToHex(SAMPLE_FRAMES[0].build()));
  const [form, setForm] = useState({ oper: '1', sha: '02:11:22:33:44:55', spa: '192.168.1.10', tha: '00:00:00:00:00:00', tpa: '192.168.1.1' });
  const [formErr, setFormErr] = useState([]);

  const input = useMemo(() => parseHexInput(hex), [hex]);
  const frame = useMemo(() => (input.errors.length ? null : parseEthernetFrame(input.bytes, { fcs: 'auto' })), [input]);
  const arp = frame?.arp;

  const build = () => {
    const errs = [];
    const sha = parseMac(form.sha);
    const tha = parseMac(form.tha);
    if (!sha.valid) errs.push(`Sender MAC: ${sha.issues[0].message}`);
    if (!tha.valid) errs.push(`Target MAC: ${tha.issues[0].message}`);
    if (!isValidIp(form.spa)) errs.push('Sender IP düzgün IPv4 ünvanı deyil.');
    if (!isValidIp(form.tpa)) errs.push('Target IP düzgün IPv4 ünvanı deyil.');
    setFormErr(errs);
    if (errs.length) return;
    const oper = Number(form.oper);
    const dest = oper === 1 ? 'FFFFFFFFFFFF' : tha.hex;
    const payload = buildArpPacket({ oper, sha: sha.hex, spa: form.spa, tha: tha.hex, tpa: form.tpa });
    setHex(bytesToHex(buildEthernetFrame({ dest, src: sha.hex, etherType: 0x0806, payload })));
  };

  return (
    <div className="arp-section">
      <div className="card">
        <div className="card-title">ARP frame təhlili</div>
        <label className="field-label" htmlFor="arp-hex">Ethernet frame (HEX)</label>
        <textarea id="arp-hex" className="textarea" style={{ minHeight: 90 }} value={hex} onChange={(e) => setHex(e.target.value)} spellCheck={false} />
        <div className="tool-row" style={{ marginTop: 10 }}>
          <span className="muted" style={{ fontSize: 13 }}>Nümunələr:</span>
          <button className="chip example-chip" onClick={() => setHex(bytesToHex(SAMPLE_FRAMES[0].build()))}>Request</button>
          <button className="chip example-chip" onClick={() => setHex(bytesToHex(SAMPLE_FRAMES[1].build()))}>Reply</button>
          <button className="chip example-chip" onClick={() => setHex(bytesToHex(buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '021122334455', etherType: 0x0806, payload: buildArpPacket({ oper: 1, sha: '021122334455', spa: '192.168.1.10', tpa: '192.168.1.10' }) })))}>Gratuitous</button>
          <button className="chip example-chip" onClick={() => setHex(bytesToHex(buildEthernetFrame({ dest: 'FFFFFFFFFFFF', src: '021122334455', etherType: 0x0806, payload: buildArpPacket({ oper: 1, sha: '021122334455', spa: '0.0.0.0', tpa: '192.168.1.10' }) })))}>Probe</button>
        </div>
        <details className="arp-build" style={{ marginTop: 16 }}>
          <summary>Frame-i sahələrdən qur</summary>
          <div className="grid grid-3" style={{ marginTop: 12 }}>
            <div><label className="field-label" htmlFor="b-op">Əməliyyat</label>
              <select id="b-op" className="input" value={form.oper} onChange={(e) => setForm({ ...form, oper: e.target.value })}><option value="1">1 · Request</option><option value="2">2 · Reply</option></select></div>
            <div><label className="field-label" htmlFor="b-sha">Sender MAC</label><input id="b-sha" className="input mono" value={form.sha} onChange={(e) => setForm({ ...form, sha: e.target.value })} /></div>
            <div><label className="field-label" htmlFor="b-spa">Sender IP</label><input id="b-spa" className="input mono" value={form.spa} onChange={(e) => setForm({ ...form, spa: e.target.value })} /></div>
            <div><label className="field-label" htmlFor="b-tha">Target MAC</label><input id="b-tha" className="input mono" value={form.tha} onChange={(e) => setForm({ ...form, tha: e.target.value })} /></div>
            <div><label className="field-label" htmlFor="b-tpa">Target IP</label><input id="b-tpa" className="input mono" value={form.tpa} onChange={(e) => setForm({ ...form, tpa: e.target.value })} /></div>
          </div>
          {formErr.length > 0 && <div className="notice error" style={{ marginTop: 12 }} role="alert"><ul>{formErr.map((e) => <li key={e}>{e}</li>)}</ul></div>}
          <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={build}>Frame yarat</button>
        </details>
      </div>

      {input.errors.length > 0 && <div className="notice error"><div>{input.errors.join(' ')}</div></div>}
      {frame && !frame.arp && (
        <div className="notice warn"><div>{frame.errors.length ? frame.errors.join(' ') : `Bu frame ARP deyil (EtherType: ${frame.etherType?.name || 'naməlum'}).`}</div></div>
      )}
      {arp && !arp.ok && <div className="notice error"><div><b>ARP paketi natamamdır</b><ul>{arp.issues.map((i) => <li key={i}>{i}</li>)}</ul></div></div>}
      {arp?.ok && (
        <>
          <div className="card">
            <div className="tool-row" style={{ justifyContent: 'space-between' }}>
              <span className={`chip ${arp.fields.kind === 'request' ? 'info' : arp.fields.kind === 'reply' ? 'ok' : 'warn'}`}>{arp.fields.operName}{arp.fields.kind === 'gratuitous' ? ' · Gratuitous' : arp.fields.kind === 'probe' ? ' · Probe' : ''}</span>
              <span className="muted mono">Ethernet: {frame.src} → {frame.dest}</span>
            </div>
            <p style={{ marginTop: 12 }}>{KIND_TEXT[arp.fields.kind]}</p>
            <div className="arp-parties">
              <div className="arp-party sender">
                <div className="card-title">Sender (göndərən)</div>
                <div className="mono arp-val">{arp.fields.sha}</div>
                <div className="mono arp-val">{arp.fields.spa}</div>
                <div className="muted">{vendor(arp.fields.sha, db) || 'İstehsalçı naməlum'}</div>
              </div>
              <div className="arp-arrow" aria-hidden="true">{arp.fields.oper === 1 ? '⇢' : '⇠'}</div>
              <div className="arp-party target">
                <div className="card-title">Target (hədəf)</div>
                <div className="mono arp-val">{arp.fields.tha}</div>
                <div className="mono arp-val">{arp.fields.tpa}</div>
                <div className="muted">{arp.fields.tha === '00:00:00:00:00:00' ? 'MAC naməlum (soruşulur)' : vendor(arp.fields.tha, db) || 'İstehsalçı naməlum'}</div>
              </div>
            </div>
            {arp.fields.notes.map((n) => <p key={n} className="muted" style={{ marginTop: 10, fontSize: 13.5 }}>{n}</p>)}
            {arp.issues.map((n) => <p key={n} style={{ marginTop: 10, fontSize: 13.5, color: 'var(--warn)' }}>{n}</p>)}
            {frame.warnings.map((n) => <p key={n} style={{ marginTop: 10, fontSize: 13.5, color: 'var(--warn)' }}>{n}</p>)}
          </div>
          <div className="card">
            <div className="card-title">ARP Request və Reply fərqi</div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Sahə</th><th>Request</th><th>Reply</th></tr></thead>
                <tbody>
                  <tr><td>Opcode</td><td>1</td><td>2</td></tr>
                  <tr><td>Ethernet hədəf</td><td>Broadcast (FF:FF:FF:FF:FF:FF)</td><td>Sorğunu göndərənin MAC-ı (unicast)</td></tr>
                  <tr><td>Sender MAC / IP</td><td>Soruşanın MAC və IP-si</td><td>Cavab verənin (IP sahibinin) MAC və IP-si</td></tr>
                  <tr><td>Target MAC</td><td>00:00:00:00:00:00 (naməlum)</td><td>Soruşanın MAC-ı</td></tr>
                  <tr><td>Target IP</td><td>MAC-ı axtarılan IP</td><td>Soruşanın IP-si</td></tr>
                  <tr><td>Kim cavab verir</td><td>Yalnız Target IP sahibi</td><td>Cavab yoxdur</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function CacheTable() {
  const { db } = useToolkit();
  const [text, setText] = useState('');
  const [sample, setSample] = useState(false);
  const parsed = useMemo(() => parseArpTable(text), [text]);
  const anomalies = useMemo(() => findNetworkAnomalies({ arp: parsed.entries, table: [] }), [parsed]);

  return (
    <div className="arp-section">
      <div className="card">
        <div className="card-title">ARP Cache cədvəli</div>
        <p className="muted" style={{ fontSize: 14, marginBottom: 12 }}>Kompüterinizdə <span className="mono">arp -a</span> (Windows/macOS) və ya <span className="mono">ip neigh</span> (Linux) əmrinin nəticəsini yapışdırın. Brauzer ARP cache-ni özü oxuya bilmir.</p>
        <textarea className="textarea" value={text} onChange={(e) => { setText(e.target.value); setSample(false); }} placeholder="192.168.1.1  00-11-22-33-44-55  dynamic" spellCheck={false} aria-label="ARP cədvəli" />
        <div className="tool-row" style={{ marginTop: 10 }}>
          <button className="btn btn-sm" onClick={() => { setText(SAMPLE_ARP); setSample(true); }}>SİMULYASİYA nümunəsini yüklə</button>
          <button className="btn btn-sm" onClick={() => { setText(''); setSample(false); }} disabled={!text}>Təmizlə</button>
          {text.trim() && <span className={`chip ${sample ? 'simulation' : 'real'}`}>{sample ? 'SİMULYASİYA' : 'Real (sizin məlumatınız)'}</span>}
        </div>
      </div>
      {parsed.entries.length > 0 ? (
        <>
          <div className="card">
            <div className="card-title">Qeydlər ({parsed.entries.length})</div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>IP</th><th>MAC</th><th>İstehsalçı</th><th>Tip</th></tr></thead>
                <tbody>
                  {parsed.entries.map((e, i) => (
                    <tr key={i}>
                      <td className="mono">{e.ip}</td>
                      <td className="mono">{fmtMac(e.mac)}</td>
                      <td>{vendor(fmtMac(e.mac), db) || 'Naməlum'}</td>
                      <td>{e.type || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsed.skipped.length > 0 && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Oxunmayan/natamam sətirlər: {parsed.skipped.map((s) => `${s.line} (${s.reason})`).join('; ')}</p>}
          </div>
          <div className="card">
            <div className="card-title">Aşkarlanan uyğunsuzluqlar</div>
            {anomalies.length === 0 ? <p className="muted">Təkrar və ya konflikt aşkarlanmadı.</p> : (
              <div style={{ display: 'grid', gap: 10 }}>
                {anomalies.map((a, i) => (
                  <div key={i} className={`notice ${a.severity === 'warn' ? 'warn' : 'info'}`}><div><b>{a.title}</b><div style={{ marginTop: 4 }}>{a.detail}</div><div className="muted" style={{ marginTop: 4 }}>{a.reason}</div></div></div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        text.trim() && <div className="notice warn"><div>Mətndə ARP qeydi tapılmadı.</div></div>
      )}
    </div>
  );
}

function Simulator() {
  const { addEvents } = useToolkit();
  const topo = useMemo(() => defaultTopology(), []);
  const hosts = topo.devices.filter((d) => d.type === 'pc');
  const [state, setState] = useState(newState);
  const [src, setSrc] = useState('pc1');
  const [dst, setDst] = useState('pc3');
  const [steps, setSteps] = useState([]);
  const [summary, setSummary] = useState(null);
  const [prevArp, setPrevArp] = useState({});
  const player = useStepPlayer(steps.length, { interval: 1500 });

  const run = () => {
    setPrevArp(state.arp);
    const r = runTraffic(topo, state, { mode: 'arp', src, dst });
    setSteps(r.steps);
    setSummary(r);
    setState(r.state);
    player.reset();
    addEvents('ARP Simulator', stepsToEvents(r.steps, 'ARP Simulator'));
  };
  const clear = () => {
    setState(newState());
    setSteps([]);
    setSummary(null);
    player.reset();
  };

  const arpView = !steps.length ? state.arp : player.index >= 0 ? steps[player.index].snap.arp : prevArp;

  return (
    <div className="arp-section">
      <div className="card">
        <div className="card-title">ARP Simulator <span className="chip simulation">SİMULYASİYA</span></div>
        <p className="muted" style={{ fontSize: 14, marginBottom: 12 }}>Virtual şəbəkədə (3 PC + Switch) bir cihaz digərinin MAC ünvanını ARP ilə necə tapır. Real şəbəkəyə heç bir paket göndərilmir.</p>
        <div className="grid grid-3">
          <div><label className="field-label" htmlFor="as-src">Soruşan cihaz</label>
            <select id="as-src" className="input" value={src} onChange={(e) => setSrc(e.target.value)}>{hosts.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.interfaces[0].ip})</option>)}</select></div>
          <div><label className="field-label" htmlFor="as-dst">MAC-ı axtarılan cihaz</label>
            <select id="as-dst" className="input" value={dst} onChange={(e) => setDst(e.target.value)}>{hosts.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.interfaces[0].ip})</option>)}</select></div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={run} disabled={src === dst}>ARP-ı işlət</button>
            <button className="btn" onClick={clear}>ARP cache-i təmizlə</button>
          </div>
        </div>
        {src === dst && <p className="notice warn" style={{ marginTop: 12 }}>Fərqli cihazlar seçin.</p>}
        {summary && <div className={`notice ${summary.ok ? 'ok' : 'error'}`} style={{ marginTop: 14 }}><div>{summary.summary}</div></div>}
      </div>
      <div className="grid grid-2">
        <div className="card"><div className="card-title">Addımlar</div><StepList steps={steps} player={player} emptyText="«ARP-ı işlət» düyməsini basın." /></div>
        <div className="card">
          <div className="card-title">ARP cache-lər</div>
          {hosts.map((h) => {
            const c = arpView[h.id] || {};
            const rows = Object.entries(c);
            return (
              <div key={h.id} style={{ marginBottom: 12 }}>
                <b>{h.name}</b> <span className="muted mono">{fmtMac(h.interfaces[0].mac)} · {h.interfaces[0].ip}</span>
                {rows.length ? (
                  <div className="table-wrap" style={{ marginTop: 6 }}><table className="table"><tbody>{rows.map(([ip, mac]) => <tr key={ip}><td className="mono">{ip}</td><td className="mono">{fmtMac(mac)}</td></tr>)}</tbody></table></div>
                ) : <p className="muted" style={{ fontSize: 13 }}>Boşdur</p>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const TABS = [['analyze', 'ARP təhlili'], ['cache', 'ARP Cache'], ['sim', 'ARP Simulator']];

export default function ARPAnalyzer() {
  const [tab, setTab] = useState('analyze');
  return (
    <ToolPage title="ARP Analyzer" phase="Mərhələ 3 · Şəbəkə təhlili" description="ARP frame-lərini təhlil edir (Request/Reply, Sender və Target MAC/IP), ARP Cache cədvəlini oxuyur və ARP Simulator ilə IP-dən MAC-ın necə tapıldığını addım-addım göstərir.">
      <div className="intel-tabs" role="tablist" style={{ position: 'static' }}>
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`intel-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === 'analyze' && <Analyze />}
      {tab === 'cache' && <CacheTable />}
      {tab === 'sim' && <Simulator />}
    </ToolPage>
  );
}
