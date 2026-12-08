import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { analyzeMac, parseMac } from '../../utils/macUtils.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import MacField from '../common/MacField.jsx';
import './MACValidator.css';

const TESTS = [
  '00:1A:2B:3C:4D:5E',
  '00-1a-2b-3c-4d-5e',
  '001A.2B3C.4D5E',
  '001a2b3c4d5e',
  'FF:FF:FF:FF:FF:FF',
  '01:00:5E:00:00:FB',
  '02:42:AC:11:00:02',
  '00:1A:2B:3C:4D',
  '00:1A:2B:3C:4D:5G',
  '00:1A-2B:3C-4D:5E',
  '001A.2B3C.4D5E.6F70',
];

export default function MACValidator() {
  const { db } = useToolkit();
  const [value, setValue] = useState('');
  const parsed = useMemo(() => (value.trim() ? parseMac(value) : null), [value]);
  const a = parsed?.valid ? analyzeMac(parsed.hex) : null;
  const oui = a && db ? lookupOui(parsed.hex, db) : null;

  return (
    <ToolPage title="MAC Validator" phase="Mərhələ 2 · MAC alətləri" description="MAC ünvanının EUI-48 formatını yoxlayır, yanlış formatların səbəbini izah edir və ünvanı unicast, multicast, broadcast, universal və lokal xüsusiyyətlərinə görə təsnif edir.">
      <MacField id="val-mac" value={value} onChange={setValue} issues={[]} examples={[['00:1A:2B:3C:4D:5E', 'Düzgün'], ['00:1A:2B:3C:4D', 'Qısa'], ['01:00:5E:00:00:FB', 'Multicast'], ['FF:FF:FF:FF:FF:FF', 'Broadcast']]} placeholder="Yoxlamaq üçün MAC ünvanını yazın (yazdıqca yoxlanılır)" />

      {parsed && (
        <div className={`card val-result ${parsed.valid ? 'ok' : 'bad'}`} aria-live="polite">
          <div className="val-badge">{parsed.valid ? '✓ Düzgün EUI-48 ünvanı' : '✕ Yanlış MAC ünvanı'}</div>
          {!parsed.valid && (
            <ul className="val-issues">
              {parsed.issues.map((i) => (
                <li key={i.code}>{i.message}</li>
              ))}
            </ul>
          )}
          {parsed.valid && (
            <>
              {parsed.warnings.map((w) => (
                <div key={w.code} className="notice info" style={{ marginTop: 12 }}>
                  <div>{w.message}</div>
                </div>
              ))}
              <dl className="kv" style={{ marginTop: 16 }}>
                <dt>Format</dt>
                <dd>{parsed.formatLabel}</dd>
                <dt>Normallaşdırılmış</dt>
                <dd className="mono">{a.formats.colon}</dd>
                <dt>Ötürmə növü (I/G)</dt>
                <dd>
                  <span className={`chip ${a.cast === 'unicast' ? 'ok' : 'info'}`}>{a.castLabel}</span> <span className="muted">I/G bit = {a.igBit}</span>
                </dd>
                <dt>Təyinat (U/L)</dt>
                <dd>
                  <span className={`chip ${a.administration === 'universal' ? 'ok' : 'purple'}`}>{a.administrationLabel}</span> <span className="muted">U/L bit = {a.ulBit}</span>
                </dd>
                <dt>İstehsalçı</dt>
                <dd>{oui ? (oui.found ? oui.name : oui.status === 'locally-administered' ? 'Tətbiq olunmur (lokal ünvan)' : 'Naməlum') : 'OUI bazası yüklənir…'}</dd>
                <dt>Xüsusi ünvan</dt>
                <dd>{a.special.length ? a.special.map((s) => s.name).join('; ') : 'Yoxdur'}</dd>
              </dl>
            </>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-title">Yoxlama nümunələri</div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Daxil edilən</th>
                <th>Nəticə</th>
                <th>Təsnifat / Səbəb</th>
              </tr>
            </thead>
            <tbody>
              {TESTS.map((t) => {
                const r = parseMac(t);
                const x = r.valid ? analyzeMac(r.hex) : null;
                return (
                  <tr key={t} className="val-row" onClick={() => setValue(t)} title="Yoxlamaq üçün klikləyin">
                    <td className="mono">{t}</td>
                    <td>
                      <span className={`chip ${r.valid ? 'ok' : 'danger'}`}>{r.valid ? 'Düzgün' : 'Yanlış'}</span>
                    </td>
                    <td>{r.valid ? `${x.castLabel} · ${x.administration === 'universal' ? 'Universal' : 'Locally Administered'}` : r.issues[0].message}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ToolPage>
  );
}
