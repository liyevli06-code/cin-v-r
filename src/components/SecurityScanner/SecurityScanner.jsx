import { Fragment, useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeIntelligence } from '../../utils/intelligenceUtils.js';
import { buildNetworkContext, SAMPLE_ARP, SAMPLE_SWITCH } from '../../utils/networkUtils.js';
import { downloadBlob, toCsv } from '../../utils/exportUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import './SecurityScanner.css';

const MAX = 200;
const SAMPLE = '3C:5A:B4:12:34:56\nDA:A1:19:4C:7E:02\n00:1B:44:11:3A:B7\n3C:5A:B4:12:34:56\n02:11:22:33:44:55\n01:00:5E:00:00:FB';

export default function SecurityScanner() {
  const { db } = useToolkit();
  const [macs, setMacs] = useState('');
  const [arp, setArp] = useState('');
  const [sw, setSw] = useState('');
  const [sample, setSample] = useState(false);
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState(null);

  const scan = () => {
    const tokens = macs.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const net = buildNetworkContext({ arpText: arp, switchText: sw, source: sample ? 'simulation' : 'user' });
    const seen = new Map();
    const rows = tokens.slice(0, MAX).map((t, i) => {
      const r = analyzeIntelligence(t, db, net);
      const hex = r.ok ? r.parsed.hex : null;
      if (hex) seen.set(hex, (seen.get(hex) || 0) + 1);
      return { n: i + 1, input: t, r, hex };
    });
    setRes({ rows, seen, net, truncated: tokens.length > MAX, sample, at: new Date() });
    setOpen(null);
  };

  const stats = useMemo(() => {
    if (!res) return null;
    const valid = res.rows.filter((x) => x.r.ok);
    return {
      total: res.rows.length,
      invalid: res.rows.length - valid.length,
      attention: valid.filter((x) => x.r.summary.attention > 0).length,
      dupInput: [...res.seen.values()].filter((c) => c > 1).length,
    };
  }, [res]);

  const exportCsv = () => {
    const head = ['№', 'Giriş', 'Düzgün', 'MAC', 'İstehsalçı', 'Diqqət sayı', 'Nəticə', 'Mənbə'];
    const body = res.rows.map((x) => [x.n, x.input, x.r.ok ? 'bəli' : 'xeyr', x.r.ok ? x.r.identity.mac : '', x.r.ok ? x.r.identity.vendor || 'Naməlum' : '', x.r.ok ? x.r.summary.attention : '', x.r.ok ? x.r.summary.headline : x.r.parsed.issues[0]?.message, res.sample ? 'SİMULYASİYA' : 'İstifadəçi məlumatı']);
    downloadBlob(new Blob([toCsv([head, ...body])], { type: 'text/csv;charset=utf-8' }), 'security-scan.csv');
  };

  return (
    <ToolPage title="Security Scanner" phase="Mərhələ 5 · Təhlükəsizlik" description="Bir neçə MAC ünvanı birdən yoxlayır: format, istehsalçı, lokal/randomized ünvanlar, siyahıdakı təkrarlar və (əgər təqdim edilsə) ARP/switch cədvəllərindəki uyğunsuzluqlar. Nəticələr «diqqət tələb edir» səviyyəsindədir, hücum sübutu deyil. Heç bir şəbəkə skanı aparılmır.">
      <div className="card">
        <label className="field-label" htmlFor="sc-macs">MAC ünvanları (hər sətirdə bir, maks. {MAX})</label>
        <textarea id="sc-macs" className="textarea" style={{ minHeight: 130 }} value={macs} onChange={(e) => { setMacs(e.target.value); }} spellCheck={false} />
        <div className="grid grid-2" style={{ marginTop: 14 }}>
          <div><label className="field-label" htmlFor="sc-arp">ARP cədvəli (istəyə bağlı)</label><textarea id="sc-arp" className="textarea" value={arp} onChange={(e) => { setArp(e.target.value); setSample(false); }} spellCheck={false} /></div>
          <div><label className="field-label" htmlFor="sc-sw">Switch MAC cədvəli (istəyə bağlı)</label><textarea id="sc-sw" className="textarea" value={sw} onChange={(e) => { setSw(e.target.value); setSample(false); }} spellCheck={false} /></div>
        </div>
        <div className="tool-row" style={{ marginTop: 14 }}>
          <button className="btn btn-primary" onClick={scan} disabled={!macs.trim()}>Yoxla</button>
          <button className="btn btn-sm" onClick={() => { setMacs(SAMPLE); setArp(SAMPLE_ARP); setSw(SAMPLE_SWITCH); setSample(true); }}>SİMULYASİYA nümunəsi</button>
          <button className="btn btn-sm" onClick={() => { setMacs(''); setArp(''); setSw(''); setSample(false); setRes(null); }}>Təmizlə</button>
        </div>
      </div>

      {res && stats && (
        <>
          <div className="grid grid-4 sc-stats">
            <div className="card"><div className="muted">Yoxlanıldı</div><div className="sc-num">{stats.total}</div></div>
            <div className="card"><div className="muted">Yanlış format</div><div className="sc-num">{stats.invalid}</div></div>
            <div className="card"><div className="muted">Diqqət tələb edən</div><div className="sc-num">{stats.attention}</div></div>
            <div className="card"><div className="muted">Siyahıda təkrar</div><div className="sc-num">{stats.dupInput}</div></div>
          </div>
          {res.truncated && <div className="notice warn"><div>Yalnız ilk {MAX} ünvan yoxlanıldı.</div></div>}
          <div className="card">
            <div className="tool-row" style={{ justifyContent: 'space-between' }}>
              <div className="tool-row"><div className="card-title" style={{ margin: 0 }}>Nəticələr</div><span className={`chip ${res.sample ? 'simulation' : res.net.source === 'none' ? '' : 'real'}`}>{res.sample ? 'SİMULYASİYA şəbəkə məlumatı' : res.net.source === 'none' ? 'Şəbəkə məlumatı yoxdur' : 'İstifadəçi şəbəkə məlumatı'}</span></div>
              <button className="btn btn-sm" onClick={exportCsv}>CSV ixrac</button>
            </div>
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table className="table">
                <thead><tr><th>#</th><th>MAC</th><th>İstehsalçı</th><th>Nəticə</th><th></th></tr></thead>
                <tbody>
                  {res.rows.map((x) => (
                    <Fragment key={x.n}>
                      <tr>
                        <td>{x.n}</td>
                        <td className="mono">{x.r.ok ? x.r.identity.mac : x.input}</td>
                        <td>{x.r.ok ? x.r.identity.vendor || 'Naməlum' : '—'}</td>
                        <td>{x.r.ok ? <><span className={`chip ${x.r.summary.attention ? 'warn' : 'ok'}`}>{x.r.summary.headline}</span>{res.seen.get(x.hex) > 1 && <span className="chip warn" style={{ marginLeft: 6 }}>siyahıda {res.seen.get(x.hex)}×</span>}</> : <span className="chip error">{x.r.parsed.issues[0]?.message}</span>}</td>
                        <td>{x.r.ok && <button className="btn btn-sm" onClick={() => setOpen(open === x.n ? null : x.n)} aria-expanded={open === x.n}>Ətraflı</button>}</td>
                      </tr>
                      {open === x.n && (
                        <tr><td colSpan={5}>
                          <div className="sc-detail">{x.r.security.map((c) => <div key={c.id} className={`notice ${c.severity === 'warn' ? 'warn' : c.severity === 'info' ? 'info' : 'ok'}`}><div><b>{c.title}</b>: {c.result}<div className="muted" style={{ marginTop: 4 }}>{c.explanation}</div></div></div>)}</div>
                        </td></tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </ToolPage>
  );
}
