import { useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { lookupOui } from '../../utils/ouiUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import './InterfaceInspector.css';

const normMac = (m) => (m ? m.replace(/[^0-9a-f]/gi, '').toUpperCase() : null);

export default function InterfaceInspector() {
  const { db, analyze, navigate } = useToolkit();
  const [url, setUrl] = useState('http://127.0.0.1:7788');
  const [token, setToken] = useState('');
  const [status, setStatus] = useState({ kind: 'idle' });
  const [data, setData] = useState(null);

  const connect = async () => {
    setStatus({ kind: 'loading' });
    setData(null);
    let base;
    try { base = new URL(url.trim()); } catch { return setStatus({ kind: 'error', text: 'Agent ünvanı düzgün URL deyil.' }); }
    if (!['127.0.0.1', 'localhost'].includes(base.hostname)) return setStatus({ kind: 'error', text: 'Təhlükəsizlik üçün yalnız 127.0.0.1 / localhost ünvanına qoşulmaq olar.' });
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch(`${base.origin}/interfaces`, { headers: { 'X-Agent-Token': token.trim() }, signal: ctl.signal });
      clearTimeout(t);
      const body = await r.json().catch(() => ({}));
      if (r.status === 401) return setStatus({ kind: 'error', text: 'Token yanlışdır. Agentin terminalda göstərdiyi tokeni yapışdırın.' });
      if (r.status === 403) return setStatus({ kind: 'error', text: body.message || 'Bu saytın origin-i agent tərəfindən icazəli deyil.' });
      if (!r.ok) return setStatus({ kind: 'error', text: `Agent xəta qaytardı (HTTP ${r.status}).` });
      setData(body);
      setStatus({ kind: 'ok' });
    } catch (e) {
      setStatus({ kind: 'error', text: e.name === 'AbortError' ? 'Agent 5 saniyə ərzində cavab vermədi.' : 'Agentə qoşulmaq alınmadı. Agent işləmir, port səhvdir və ya brauzer (məs. Safari) HTTPS saytdan localhost-a sorğunu bloklayır. Sayt-ı «npm run dev» ilə lokal açmaq bu problemi aradan qaldırır.' });
    }
  };

  const vendor = (mac) => {
    const hex = normMac(mac);
    if (!hex || !db) return 'Naməlum';
    const r = lookupOui(hex, db);
    return r.found ? r.name : r.status === 'locally-administered' ? 'Lokal ünvan' : 'Naməlum';
  };

  return (
    <ToolPage title="Interface Inspector" phase="Mərhələ 3 · Şəbəkə təhlili" description="Kompüterinizin şəbəkə interfeyslərini (MAC, IP, vəziyyət) göstərir. Brauzer təhlükəsizlik səbəbindən bu məlumatı özü oxuya bilmir, ona görə kiçik lokal agent lazımdır.">
      <div className="notice info"><div><b>Brauzer niyə birbaşa oxuya bilmir?</b><div style={{ marginTop: 4 }}>Veb səhifələr cihazın MAC ünvanına və interfeys siyahısına çıxış əldə edə bilməz (məxfilik qaydası). Real məlumat yalnız sizin kompüterdə işləyən agentdən gəlir; agent yalnız 127.0.0.1-də dinləyir, token tələb edir və heç nəyi dəyişmir.</div></div></div>

      <div className="card">
        <div className="card-title">1. Agenti işə salın</div>
        <p className="muted" style={{ fontSize: 14 }}>Layihə qovluğunda (Node.js 18+ lazımdır):</p>
        <pre className="code-block mono">node agent/interface-agent.mjs</pre>
        <p className="muted" style={{ fontSize: 14 }}>Terminalda çıxan <b>Token</b>-i aşağıya yapışdırın. Vercel-də yerləşdirilmiş saytdan qoşulmaq üçün agenti <span className="mono">ALLOWED_ORIGIN=https://sayt-ünvanınız</span> ilə başladın.</p>
        <div className="grid grid-2" style={{ marginTop: 12 }}>
          <div><label className="field-label" htmlFor="ag-url">Agent ünvanı</label><input id="ag-url" className="input mono" value={url} onChange={(e) => setUrl(e.target.value)} /></div>
          <div><label className="field-label" htmlFor="ag-token">Token</label><input id="ag-token" className="input mono" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="agentin verdiyi token" autoComplete="off" /></div>
        </div>
        <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={connect} disabled={status.kind === 'loading' || !token.trim()}>{status.kind === 'loading' ? 'Qoşulur…' : 'Qoşul və interfeysləri oxu'}</button>
        {status.kind === 'error' && <div className="notice error" style={{ marginTop: 14 }} role="alert"><div>{status.text}</div></div>}
      </div>

      {data && (
        <div className="card">
          <div className="tool-row" style={{ justifyContent: 'space-between' }}>
            <div className="card-title" style={{ margin: 0 }}>Interfeyslər · {data.hostname} ({data.platform})</div>
            <span className="chip real">REAL · lokal agent</span>
          </div>
          <p className="muted" style={{ fontSize: 13, margin: '8px 0 14px' }}>Oxunma vaxtı: {new Date(data.collectedAt).toLocaleString('az')}. «Naməlum» — agent bu məlumatı əməliyyat sistemindən ala bilmədi.</p>
          <div className="if-list">
            {data.interfaces.map((i) => {
              const hex = normMac(i.mac);
              return (
                <div className="if-card" key={i.name}>
                  <div className="tool-row" style={{ justifyContent: 'space-between' }}>
                    <b>{i.name}</b>
                    <span className="tool-row" style={{ gap: 6 }}>
                      {i.internal && <span className="chip">loopback</span>}
                      {i.virtual === true && <span className="chip">virtual</span>}
                      {i.virtual === false && <span className="chip">fiziki</span>}
                      <span className={`chip ${i.state === 'up' ? 'ok' : ''}`}>{i.state ? i.state : 'Naməlum'}</span>
                    </span>
                  </div>
                  <div className="kv" style={{ marginTop: 8 }}>
                    <div><span className="muted">MAC</span> <span className="mono">{i.mac ? i.mac.toUpperCase() : 'Naməlum'}</span></div>
                    <div><span className="muted">İstehsalçı</span> {i.mac ? vendor(i.mac) : 'Naməlum'}</div>
                    {i.addresses.map((a) => <div key={a.address}><span className="muted">{a.family}</span> <span className="mono">{a.cidr || a.address}</span></div>)}
                  </div>
                  {hex && <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => { analyze(hex); navigate('intelligence'); }}>MAC Intelligence-də aç</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ToolPage>
  );
}
