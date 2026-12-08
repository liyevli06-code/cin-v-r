import { useMemo, useRef, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeMac, parseMac } from '../../utils/macUtils.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import { downloadBlob, toCsv } from '../../utils/exportUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import './BatchAnalyzer.css';

const SAMPLE = `3C:5A:B4:12:34:56
00-50-56-AA-BB-CC
0050.5600.0A01
DA:A1:19:4C:7E:02
01:00:5E:00:00:FB
FF:FF:FF:FF:FF:FF
3c5ab4123456
00:1A:2B:3C:4D
XX:11:22:33:44:55
B8:27:EB:00:00:01`;

const MAX = 5000;

export default function BatchAnalyzer() {
  const { db } = useToolkit();
  const [text, setText] = useState(SAMPLE);
  const [filter, setFilter] = useState('all');
  const [fileError, setFileError] = useState(null);
  const fileRef = useRef(null);

  const rows = useMemo(() => {
    const tokens = text.split(/[\s,;]+/).filter(Boolean);
    const limited = tokens.slice(0, MAX);
    const parsed = limited.map((input, i) => ({ n: i + 1, input, r: parseMac(input) }));
    const counts = new Map();
    parsed.forEach((p) => p.r.valid && counts.set(p.r.hex, (counts.get(p.r.hex) || 0) + 1));
    const seen = new Map();
    return {
      truncated: tokens.length > MAX,
      total: tokens.length,
      list: parsed.map((p) => {
        if (!p.r.valid) return { ...p, valid: false, note: p.r.issues[0].message };
        const a = analyzeMac(p.r.hex);
        const oui = db ? lookupOui(p.r.hex, db) : null;
        const occurrence = (seen.set(p.r.hex, (seen.get(p.r.hex) || 0) + 1), seen.get(p.r.hex));
        return {
          ...p,
          valid: true,
          hex: p.r.hex,
          mac: a.formats.colon,
          vendor: oui?.found ? oui.name : oui?.status === 'locally-administered' ? 'Tətbiq olunmur (lokal)' : 'Naməlum',
          cast: a.castLabel,
          admin: a.administration === 'universal' ? 'Universal' : 'Locally Administered',
          dupCount: counts.get(p.r.hex),
          isDupRepeat: occurrence > 1,
        };
      }),
    };
  }, [text, db]);

  const list = rows.list;
  const stats = useMemo(() => {
    const valid = list.filter((r) => r.valid);
    const unique = new Set(valid.map((r) => r.hex));
    return {
      total: list.length,
      valid: valid.length,
      invalid: list.length - valid.length,
      unique: unique.size,
      dupGroups: [...new Set(valid.filter((r) => r.dupCount > 1).map((r) => r.hex))].length,
      local: valid.filter((r) => r.admin !== 'Universal').length,
      group: valid.filter((r) => !r.cast.startsWith('Unicast')).length,
    };
  }, [list]);

  const shown = list.filter((r) => (filter === 'all' ? true : filter === 'valid' ? r.valid : filter === 'invalid' ? !r.valid : filter === 'dup' ? r.valid && r.dupCount > 1 : true));

  const exportCsv = () => {
    const head = ['#', 'Daxil edilən', 'Status', 'MAC', 'İstehsalçı', 'Ötürmə növü', 'Təyinat', 'Təkrar sayı', 'Qeyd'];
    const body = list.map((r) => [r.n, r.input, r.valid ? 'Düzgün' : 'Yanlış', r.mac || '', r.vendor || '', r.cast || '', r.admin || '', r.valid ? r.dupCount : '', r.note || '']);
    downloadBlob(new Blob([toCsv([head, ...body])], { type: 'text/csv;charset=utf-8' }), 'mac-batch-analysis.csv');
  };
  const exportJson = () => {
    const data = { generatedAt: new Date().toISOString(), summary: stats, items: list.map(({ n, input, valid, mac, vendor, cast, admin, dupCount, note }) => ({ n, input, valid, mac, vendor, cast, admin, dupCount, note })) };
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'mac-batch-analysis.json');
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setFileError(null);
    if (f.size > 2_000_000) return setFileError('Fayl çox böyükdür (maksimum 2 MB).');
    try {
      setText(await f.text());
    } catch {
      setFileError('Fayl oxuna bilmədi.');
    }
  };

  return (
    <ToolPage title="MAC Batch Analyzer" phase="Mərhələ 2 · MAC alətləri" description="Çoxlu MAC ünvanını eyni anda analiz edir, nəticəni cədvəldə göstərir, təkrarlanan ünvanları aşkarlayır və CSV/JSON kimi ixrac edir.">
      <div className="card">
        <label className="field-label" htmlFor="batch-text">MAC ünvanları (sətir, vergül, nöqtəli vergül və ya boşluqla ayrılmış; maksimum {MAX})</label>
        <textarea id="batch-text" className="textarea batch-text" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        <div className="tool-row" style={{ marginTop: 12 }}>
          <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>Fayl yüklə (.txt, .csv)</button>
          <input ref={fileRef} type="file" accept=".txt,.csv,text/plain,text/csv" hidden onChange={onFile} />
          <button className="btn btn-sm" onClick={() => setText(SAMPLE)}>Nümunə yüklə</button>
          <button className="btn btn-sm" onClick={() => setText('')} disabled={!text}>Təmizlə</button>
        </div>
        {fileError && <div className="notice error" style={{ marginTop: 12 }}><div>{fileError}</div></div>}
        {rows.truncated && <div className="notice warn" style={{ marginTop: 12 }}><div>{rows.total} ünvandan yalnız ilk {MAX} analiz edildi.</div></div>}
      </div>

      <div className="grid grid-4">
        {[['Cəmi', stats.total, ''], ['Düzgün', stats.valid, 'ok'], ['Yanlış', stats.invalid, stats.invalid ? 'danger' : ''], ['Unikal', stats.unique, ''], ['Təkrarlanan qrup', stats.dupGroups, stats.dupGroups ? 'warn' : ''], ['Lokal (U/L=1)', stats.local, ''], ['Multicast / Broadcast', stats.group, '']].map(([k, v, c]) => (
          <div className="card batch-stat" key={k}>
            <div className="card-title">{k}</div>
            <div className={`big-value ${c ? `batch-${c}` : ''}`}>{v}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="tool-row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <div className="tool-row">
            {[['all', 'Hamısı'], ['valid', 'Düzgün'], ['invalid', 'Yanlış'], ['dup', 'Təkrarlar']].map(([k, l]) => (
              <button key={k} className={`btn btn-sm ${filter === k ? 'btn-primary' : ''}`} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
          <div className="tool-row">
            <button className="btn btn-sm" onClick={exportCsv} disabled={!list.length}>CSV ixracı</button>
            <button className="btn btn-sm" onClick={exportJson} disabled={!list.length}>JSON ixracı</button>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="empty-state"><b>Ünvan daxil edilməyib</b>Yuxarıdakı sahəyə MAC ünvanlarını yazın və ya fayl yükləyin.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Daxil edilən</th>
                  <th>Status</th>
                  <th>İstehsalçı</th>
                  <th>Ötürmə</th>
                  <th>Təyinat</th>
                  <th>Təkrar</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, 500).map((r) => (
                  <tr key={r.n} className={r.valid && r.dupCount > 1 ? 'hl' : ''}>
                    <td>{r.n}</td>
                    <td className="mono">{r.input}</td>
                    <td>{r.valid ? <span className="chip ok">Düzgün</span> : <span className="chip danger" title={r.note}>Yanlış</span>}</td>
                    <td>{r.valid ? r.vendor : <span className="muted">{r.note}</span>}</td>
                    <td>{r.valid ? r.cast : '—'}</td>
                    <td>{r.valid ? r.admin : '—'}</td>
                    <td>{r.valid ? (r.dupCount > 1 ? <span className="chip warn">{r.isDupRepeat ? 'təkrar' : 'ilk'} · {r.dupCount}×</span> : '—') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {shown.length > 500 && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Cədvəldə ilk 500 sətir göstərilir; ixrac bütün {list.length} sətri əhatə edir.</p>}
        <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Təkrar yoxlaması ünvanın normallaşdırılmış halına əsaslanır (məsələn, <span className="mono">3C:5A:B4:12:34:56</span> və <span className="mono">3c5ab4123456</span> eyni sayılır).</p>
      </div>
    </ToolPage>
  );
}
