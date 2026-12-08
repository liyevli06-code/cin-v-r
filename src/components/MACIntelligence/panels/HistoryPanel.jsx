import { useState } from 'react';
import { useToolkit } from '../../../context/ToolkitContext.jsx';
import { extractFacts } from '../../../hooks/useHistory.js';
import { exportHistoryCsv } from '../../../utils/exportUtils.js';
import './HistoryPanel.css';
import './Panels.css';

const FACT_LABELS = [
  ['mac', 'MAC'],
  ['vendor', 'İstehsalçı'],
  ['oui', 'OUI'],
  ['registry', 'Qeydiyyat'],
  ['cast', 'Təsnifat'],
  ['administration', 'Təyinat'],
  ['igBit', 'I/G biti'],
  ['ulBit', 'U/L biti'],
  ['attention', 'Diqqət tələb edən'],
  ['notes', 'Məlumat qeydləri'],
  ['networkSource', 'Şəbəkə mənbəyi'],
  ['ips', 'IP ünvanları'],
  ['ports', 'Switch portları'],
];

const fmt = (iso) => new Date(iso).toLocaleString('az-AZ', { dateStyle: 'medium', timeStyle: 'medium' });

export default function HistoryPanel({ report, onOpened }) {
  const { history, reopen } = useToolkit();
  const { entries, remove, clear, persistError } = history;
  const [selected, setSelected] = useState([]);
  const [confirmClear, setConfirmClear] = useState(false);

  const toggle = (id) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 2 ? [cur[1], id] : [...cur, id]));

  const picked = selected.map((id) => entries.find((e) => e.id === id)).filter(Boolean);
  let compare = null;
  if (picked.length === 2) compare = { a: picked[0].facts, b: picked[1].facts, labelA: fmt(picked[0].createdAt), labelB: fmt(picked[1].createdAt) };
  else if (picked.length === 1 && report) compare = { a: picked[0].facts, b: extractFacts(report), labelA: fmt(picked[0].createdAt), labelB: 'Cari analiz' };

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Analysis History</h3>
          <p>Analizlər yalnız bu brauzerdə (localStorage) saxlanılır. Açdıqda nəticə cari OUI bazası və saxlanmış şəbəkə mətni ilə yenidən hesablanır.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-sm" disabled={!entries.length} onClick={() => exportHistoryCsv(entries)}>
            CSV ixracı
          </button>
          {!confirmClear ? (
            <button className="btn btn-sm btn-danger" disabled={!entries.length} onClick={() => setConfirmClear(true)}>
              Tarixçəni sil
            </button>
          ) : (
            <>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => {
                  clear();
                  setSelected([]);
                  setConfirmClear(false);
                }}
              >
                Bəli, hamısını sil
              </button>
              <button className="btn btn-sm" onClick={() => setConfirmClear(false)}>
                Ləğv et
              </button>
            </>
          )}
        </div>
      </div>

      {persistError && (
        <div className="notice error">
          <div>Tarixçə brauzer yaddaşına yazıla bilmədi (yaddaş dolu və ya icazə yoxdur). Yeni qeydlər yalnız bu sessiyada qalacaq.</div>
        </div>
      )}

      {!entries.length ? (
        <div className="card" data-reveal>
          <div className="empty-state">
            <b>Tarixçə boşdur</b>
            Hər uğurlu analiz avtomatik olaraq burada saxlanılacaq.
          </div>
        </div>
      ) : (
        <div className="card" data-reveal>
          <div className="card-title">Əvvəlki analizlər ({entries.length})</div>
          <div className="hist-list">
            {entries.map((e) => (
              <div key={e.id} className={`hist-item ${selected.includes(e.id) ? 'selected' : ''}`}>
                <label className="hist-check">
                  <input type="checkbox" checked={selected.includes(e.id)} onChange={() => toggle(e.id)} aria-label={`${e.facts.mac} müqayisə üçün seç`} />
                </label>
                <div className="hist-main">
                  <div className="mono hist-mac">{e.facts.mac}</div>
                  <div className="muted hist-meta">
                    {fmt(e.createdAt)} · {e.facts.vendor}
                  </div>
                  <div className="hist-head">{e.headline}</div>
                </div>
                <div className="hist-actions">
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      reopen(e);
                      onOpened?.();
                    }}
                  >
                    Aç
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => { remove(e.id); setSelected((s) => s.filter((x) => x !== e.id)); }} aria-label="Sil">
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>
            Müqayisə üçün 2 analiz seçin (və ya 1 analiz seçib cari nəticə ilə müqayisə edin).
          </p>
        </div>
      )}

      {compare && (
        <div className="card" data-reveal>
          <div className="card-title">Müqayisə</div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sahə</th>
                  <th>{compare.labelA}</th>
                  <th>{compare.labelB}</th>
                </tr>
              </thead>
              <tbody>
                {FACT_LABELS.map(([key, label]) => {
                  const same = String(compare.a[key]) === String(compare.b[key]);
                  return (
                    <tr key={key} className={same ? '' : 'hl'}>
                      <td>{label}</td>
                      <td className="mono">{String(compare.a[key])}</td>
                      <td className="mono">{String(compare.b[key])}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Fərqli sahələr işıqlandırılıb.</p>
        </div>
      )}
    </div>
  );
}
