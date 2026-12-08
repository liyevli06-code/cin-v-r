import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeMac, diffMacs, getBits, parseMac } from '../../utils/macUtils.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import './MACComparison.css';

function Field({ id, label, value, onChange, parsed }) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <input id={id} className={`input mono ${value.trim() && !parsed.valid ? 'invalid' : ''}`} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} autoComplete="off" />
      {value.trim() && !parsed.valid && <p className="cmp-err">{parsed.issues[0].message}</p>}
    </div>
  );
}

export default function MACComparison() {
  const { db } = useToolkit();
  const [a, setA] = useState('3C:5A:B4:12:34:56');
  const [b, setB] = useState('3C:5A:B4:12:34:57');
  const pa = useMemo(() => parseMac(a), [a]);
  const pb = useMemo(() => parseMac(b), [b]);
  const both = pa.valid && pb.valid;

  const data = useMemo(() => {
    if (!both) return null;
    const diff = diffMacs(pa.hex, pb.hex);
    const bitsA = getBits(pa.hex);
    const bitsB = getBits(pb.hex);
    const aa = analyzeMac(pa.hex);
    const ab = analyzeMac(pb.hex);
    const ouiA = db ? lookupOui(pa.hex, db) : null;
    const ouiB = db ? lookupOui(pb.hex, db) : null;
    const byteDiff = aa.bytes.map((x, i) => x !== ab.bytes[i]);
    return { diff, bitsA, bitsB, aa, ab, ouiA, ouiB, byteDiff, distance: diff.filter(Boolean).length };
  }, [both, pa, pb, db]);

  const sameOui = data && data.aa.ouiHex === data.ab.ouiHex;

  return (
    <ToolPage title="MAC Comparison" phase="Mərhələ 2 · MAC alətləri" description="İki MAC ünvanını müqayisə edir: eyni olub-olmadığını, fərqli bayt və bitləri, OUI uyğunluğunu və xüsusiyyət fərqlərini göstərir.">
      <div className="card">
        <div className="grid grid-2">
          <Field id="cmp-a" label="1-ci MAC ünvanı" value={a} onChange={setA} parsed={pa} />
          <Field id="cmp-b" label="2-ci MAC ünvanı" value={b} onChange={setB} parsed={pb} />
        </div>
        <div className="tool-row" style={{ marginTop: 14 }}>
          <span className="muted" style={{ fontSize: 13 }}>Nümunələr:</span>
          <button className="chip example-chip" onClick={() => { setA('3C:5A:B4:12:34:56'); setB('3C-5A-B4-12-34-56'); }}>Eyni ünvan, fərqli format</button>
          <button className="chip example-chip" onClick={() => { setA('3C:5A:B4:12:34:56'); setB('3C:5A:B4:AA:BB:CC'); }}>Eyni OUI</button>
          <button className="chip example-chip" onClick={() => { setA('3C:5A:B4:12:34:56'); setB('3E:5A:B4:12:34:56'); }}>Yalnız U/L biti fərqli</button>
          <button className="chip example-chip" onClick={() => { setA('00:50:56:00:00:01'); setB('00:0C:29:00:00:01'); }}>Fərqli istehsalçı</button>
        </div>
      </div>

      {data && (
        <>
          <div className={`notice ${data.distance === 0 ? 'ok' : 'info'}`} aria-live="polite">
            <div>
              <b>{data.distance === 0 ? 'Ünvanlar eynidir' : `Ünvanlar fərqlidir: ${data.byteDiff.filter(Boolean).length} bayt, ${data.distance} bit fərq (Hamming məsafəsi)`}</b>
              <div className="muted" style={{ marginTop: 4 }}>
                {sameOui ? 'OUI (ilk 24 bit) eynidir: ünvanlar eyni istehsalçı prefiksinə aiddir.' : 'OUI (ilk 24 bit) fərqlidir.'}
                {data.distance === 0 && pa.format !== pb.format && ' Yazılış formatları fərqli olsa da, ünvanlar eynidir.'}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Bayt-bayt müqayisə</div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Bayt</th>
                    <th>1-ci (hex / binary)</th>
                    <th>2-ci (hex / binary)</th>
                    <th>Fərq</th>
                  </tr>
                </thead>
                <tbody>
                  {data.aa.bytes.map((x, i) => (
                    <tr key={i} className={data.byteDiff[i] ? 'hl' : ''}>
                      <td>{i + 1} {i < 3 ? <span className="chip info">OUI</span> : <span className="chip purple">NIC</span>}</td>
                      <td className="mono">{x} / {data.aa.binaryBytes[i]}</td>
                      <td className="mono">{data.ab.bytes[i]} / {data.ab.binaryBytes[i]}</td>
                      <td>{data.byteDiff[i] ? `${data.diff.slice(i * 8, i * 8 + 8).filter(Boolean).length} bit` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-title">48 bitin vizual müqayisəsi</div>
            {[['1-ci', data.bitsA], ['2-ci', data.bitsB]].map(([label, bits]) => (
              <div className="cmp-row" key={label}>
                <span className="muted cmp-label">{label}</span>
                <div className="cmp-bits mono">
                  {bits.map((bit, i) => (
                    <span key={i} className={`cmp-bit ${data.diff[i] ? 'diff' : ''} ${i % 8 === 7 ? 'gap' : ''}`} title={`Bit ${i + 1}${data.diff[i] ? ' (fərqli)' : ''}`}>
                      {bit}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Fərqli bitlər qırmızı ilə işıqlandırılıb. Hər 8 bit bir baytdır.</p>
          </div>

          <div className="card">
            <div className="card-title">Xüsusiyyətlər</div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Xüsusiyyət</th>
                    <th>1-ci</th>
                    <th>2-ci</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Normallaşdırılmış', data.aa.formats.colon, data.ab.formats.colon],
                    ['Ötürmə növü', data.aa.castLabel, data.ab.castLabel],
                    ['Təyinat', data.aa.administrationLabel, data.ab.administrationLabel],
                    ['İstehsalçı', data.ouiA?.found ? data.ouiA.name : 'Naməlum / tətbiq olunmur', data.ouiB?.found ? data.ouiB.name : 'Naməlum / tətbiq olunmur'],
                  ].map(([k, x, y]) => (
                    <tr key={k} className={x !== y ? 'hl' : ''}>
                      <td>{k}</td>
                      <td className="mono">{x}</td>
                      <td className="mono">{y}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      {!both && <div className="notice info"><div>Müqayisə üçün hər iki sahəyə düzgün MAC ünvanı daxil edin.</div></div>}
    </ToolPage>
  );
}
