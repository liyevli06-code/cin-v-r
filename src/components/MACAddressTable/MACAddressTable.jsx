import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { findNetworkAnomalies, parseSwitchTable, SAMPLE_SWITCH } from '../../utils/networkUtils.js';
import { parseMac } from '../../utils/macUtils.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import { fmtMac } from '../../utils/netEngine.js';
import { downloadBlob, toCsv } from '../../utils/exportUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import './MACAddressTable.css';

const vendorOf = (hex, db) => {
  if (!db) return 'Naməlum';
  const r = lookupOui(hex, db);
  return r.found ? r.name : r.status === 'locally-administered' ? 'Lokal ünvan' : 'Naməlum';
};

export default function MACAddressTable() {
  const { db } = useToolkit();
  const [text, setText] = useState('');
  const [isSample, setIsSample] = useState(false);
  const [filter, setFilter] = useState('');
  const [portFilter, setPortFilter] = useState('');
  const [finder, setFinder] = useState('');

  const parsed = useMemo(() => parseSwitchTable(text), [text]);
  const anomalies = useMemo(() => findNetworkAnomalies({ arp: [], table: parsed.entries }), [parsed]);

  const ports = useMemo(() => {
    const m = new Map();
    parsed.entries.forEach((e) => m.set(e.port, (m.get(e.port) || new Set()).add(e.mac)));
    return [...m.entries()].map(([port, set]) => ({ port, count: set.size })).sort((a, b) => b.count - a.count);
  }, [parsed]);

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase().replace(/[^0-9a-z]/g, '');
    return parsed.entries.filter((e) => (!portFilter || e.port === portFilter) && (!q || e.mac.toLowerCase().includes(q) || (e.vlan || '').includes(q) || vendorOf(e.mac, db).toLowerCase().replace(/[^0-9a-z]/g, '').includes(q)));
  }, [parsed, filter, portFilter, db]);

  const found = useMemo(() => {
    if (!finder.trim()) return null;
    const m = parseMac(finder);
    if (!m.valid) return { error: m.issues[0].message };
    return { mac: m.hex, hits: parsed.entries.filter((e) => e.mac === m.hex) };
  }, [finder, parsed]);

  const exportCsv = () => {
    const header = ['VLAN', 'MAC', 'İstehsalçı', 'Tip', 'Port'];
    const body = rows.map((e) => [e.vlan || '', fmtMac(e.mac), vendorOf(e.mac, db), e.type || '', e.port]);
    downloadBlob(new Blob([toCsv([header, ...body])], { type: 'text/csv;charset=utf-8' }), 'mac-address-table.csv');
  };

  return (
    <ToolPage title="MAC Address Table" phase="Mərhələ 3 · Şəbəkə təhlili" description="Switch-in MAC Address Table çıxışını (məs. Cisco «show mac address-table») yapışdırın: qeydləri süzün, MAC-ın hansı portda olduğunu tapın, portlar üzrə xülasə və uyğunsuzluqlara baxın.">
      <div className="card">
        <div className="card-title">Cədvəli daxil edin</div>
        <textarea className="textarea" style={{ minHeight: 150 }} value={text} onChange={(e) => { setText(e.target.value); setIsSample(false); }} placeholder={'  10    001b.4411.3ab7    DYNAMIC     Gi0/1'} spellCheck={false} aria-label="Switch MAC cədvəli" />
        <div className="tool-row" style={{ marginTop: 10 }}>
          <button className="btn btn-sm" onClick={() => { setText(SAMPLE_SWITCH); setIsSample(true); }}>SİMULYASİYA nümunəsini yüklə</button>
          <button className="btn btn-sm" onClick={() => { setText(''); setIsSample(false); setFilter(''); setPortFilter(''); setFinder(''); }} disabled={!text}>Təmizlə</button>
          {text.trim() && <span className={`chip ${isSample ? 'simulation' : 'real'}`}>{isSample ? 'SİMULYASİYA' : 'Real (sizin məlumatınız)'}</span>}
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Brauzer switch-ə qoşula bilmir; məlumat yalnız sizin yapışdırdığınız mətndən oxunur və heç yerə göndərilmir.</p>
      </div>

      {text.trim() && parsed.entries.length === 0 && <div className="notice warn"><div>Mətndə MAC cədvəli qeydi tapılmadı. Format nümunəsi: <span className="mono">10 001b.4411.3ab7 DYNAMIC Gi0/1</span></div></div>}

      {parsed.entries.length > 0 && (
        <>
          <div className="card">
            <div className="card-title">MAC → Port axtarışı</div>
            <div className="tool-row">
              <input className="input mono" style={{ maxWidth: 340 }} value={finder} onChange={(e) => setFinder(e.target.value)} placeholder="məs. 00:1B:44:11:3A:B7" aria-label="MAC axtarışı" />
            </div>
            {found?.error && <p className="notice error" style={{ marginTop: 10 }}>{found.error}</p>}
            {found && !found.error && (found.hits.length ? (
              <div className="notice ok" style={{ marginTop: 10 }}><div>{fmtMac(found.mac)} → {found.hits.map((h) => `${h.port}${h.vlan ? ` (VLAN ${h.vlan})` : ''}`).join(', ')}</div></div>
            ) : <p className="notice warn" style={{ marginTop: 10 }}>Bu MAC cədvəldə yoxdur (cihaz susub, qeyd köhnəlib və ya başqa switch-də ola bilər).</p>)}
          </div>

          <div className="card">
            <div className="tool-row" style={{ justifyContent: 'space-between' }}>
              <div className="card-title" style={{ margin: 0 }}>Qeydlər ({rows.length}/{parsed.entries.length})</div>
              <button className="btn btn-sm" onClick={exportCsv}>CSV ixrac</button>
            </div>
            <div className="tool-row" style={{ margin: '12px 0' }}>
              <input className="input" style={{ maxWidth: 260 }} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="MAC, VLAN və ya istehsalçı" aria-label="Süzgəc" />
              <select className="input" style={{ maxWidth: 180 }} value={portFilter} onChange={(e) => setPortFilter(e.target.value)} aria-label="Port süzgəci">
                <option value="">Bütün portlar</option>
                {ports.map((p) => <option key={p.port} value={p.port}>{p.port}</option>)}
              </select>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>VLAN</th><th>MAC</th><th>İstehsalçı</th><th>Tip</th><th>Port</th></tr></thead>
                <tbody>
                  {rows.map((e, i) => (
                    <tr key={i}><td>{e.vlan || '—'}</td><td className="mono">{fmtMac(e.mac)}</td><td>{vendorOf(e.mac, db)}</td><td>{e.type || '—'}</td><td className="mono">{e.port}</td></tr>
                  ))}
                  {!rows.length && <tr><td colSpan={5} className="muted">Süzgəcə uyğun qeyd yoxdur.</td></tr>}
                </tbody>
              </table>
            </div>
            {parsed.skipped.length > 0 && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Oxunmayan sətirlər: {parsed.skipped.map((s) => `${s.line} (${s.reason})`).join('; ')}</p>}
          </div>

          <div className="grid grid-2">
            <div className="card">
              <div className="card-title">Portlar üzrə xülasə</div>
              <div className="table-wrap"><table className="table"><thead><tr><th>Port</th><th>MAC sayı</th></tr></thead>
                <tbody>{ports.map((p) => <tr key={p.port}><td className="mono">{p.port}</td><td>{p.count}{p.count > 1 && <span className="muted"> · bir neçə cihaz (hub/AP/switch ola bilər)</span>}</td></tr>)}</tbody></table></div>
            </div>
            <div className="card">
              <div className="card-title">Uyğunsuzluqlar</div>
              {anomalies.length === 0 ? <p className="muted">Eyni MAC-ın bir neçə portda görünməsi aşkarlanmadı.</p> : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {anomalies.map((a, i) => <div key={i} className={`notice ${a.severity === 'warn' ? 'warn' : 'info'}`}><div><b>{a.title}</b><div style={{ marginTop: 4 }}>{a.detail}</div><div className="muted" style={{ marginTop: 4 }}>{a.reason}</div></div></div>)}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </ToolPage>
  );
}
