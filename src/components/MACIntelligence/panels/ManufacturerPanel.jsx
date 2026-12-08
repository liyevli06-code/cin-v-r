import { useMemo, useState } from 'react';
import { REGISTRIES } from '../../../utils/ouiUtils.js';
import './Panels.css';

const STATUS_TEXT = {
  found: null,
  'ieee-reserved': 'Prefiks IEEE Registration Authority adına qeydiyyatdadır, alt-blokun real sahibi bazada göstərilmir.',
  unregistered: 'Bu prefiks bazada tapılmadı. İstehsalçı naməlum kimi göstərilir.',
  'locally-administered': 'Lokal təyin olunmuş ünvanlar üçün istehsalçı müəyyən edilmir.',
  'no-database': 'OUI bazası yüklənməyib, istehsalçı müəyyən edilə bilmədi.',
};

const LIMIT = 80;

export default function ManufacturerPanel({ report }) {
  const m = report.manufacturer;
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState('');

  const grouped = useMemo(() => {
    const out = { 'MA-L': 0, 'MA-M': 0, 'MA-S': 0 };
    m.relatedOuis.forEach((p) => (out[p.registry] += 1));
    return out;
  }, [m.relatedOuis]);

  const visible = useMemo(() => {
    const f = filter.trim().toUpperCase().replace(/[^0-9A-F]/g, '');
    const list = f ? m.relatedOuis.filter((p) => p.prefix.includes(f)) : m.relatedOuis;
    return showAll || f ? list : list.slice(0, LIMIT);
  }, [m.relatedOuis, showAll, filter]);

  const reg = m.registry ? REGISTRIES[m.registry] : null;

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Manufacturer Intelligence</h3>
          <p>İstehsalçı IEEE Registration Authority məlumat bazasından müəyyən edilir (MA-L, MA-M və MA-S qeydiyyatları, ən uzun prefiks üstünlüklə).</p>
        </div>
      </div>

      {!m.found && (
        <div className={`notice ${m.status === 'unregistered' ? 'warn' : 'info'}`} data-reveal>
          <div>
            <b>İstehsalçı: Naməlum</b>
            <div style={{ marginTop: 4 }}>{STATUS_TEXT[m.status] || m.note}</div>
            {m.note && m.note !== STATUS_TEXT[m.status] && <div style={{ marginTop: 4 }}>{m.note}</div>}
          </div>
        </div>
      )}

      {m.found && (
        <div className="grid grid-2">
          <div className="card" data-reveal>
            <div className="card-title">IEEE qeydiyyat məlumatları</div>
            <dl className="kv">
              <dt>İstehsalçı</dt>
              <dd>
                <b>{m.name}</b>
              </dd>
              <dt>Ünvan</dt>
              <dd>{m.address || '—'}</dd>
              <dt>Ölkə</dt>
              <dd>{m.country || '—'}</dd>
              <dt>Uyğun prefiks</dt>
              <dd className="mono">{m.prefix}</dd>
              <dt>Qeydiyyat növü</dt>
              <dd>{reg?.label}</dd>
              <dt>Blok təsviri</dt>
              <dd>{reg?.description}</dd>
              <dt>Baza tarixi</dt>
              <dd>{m.snapshotDate}</dd>
            </dl>
            {m.note && (
              <p className="muted" style={{ marginTop: 12, fontSize: 13.5 }}>
                {m.note}
              </p>
            )}
          </div>

          <div className="card" data-reveal>
            <div className="card-title">İstehsalçıya aid OUI prefiksləri</div>
            <div className="big-value">{m.relatedCount}</div>
            <div className="chip-row">
              <span className="chip info">MA-L: {grouped['MA-L']}</span>
              <span className="chip purple">MA-M: {grouped['MA-M']}</span>
              <span className="chip warn">MA-S: {grouped['MA-S']}</span>
            </div>
            <p className="muted" style={{ marginTop: 12, fontSize: 13.5 }}>
              Eyni ad, ünvan və ölkə ilə qeydiyyatdan keçmiş bütün prefikslər sayılır. İstehsalçı bir neçə hüquqi qurum adı altında da qeydiyyatda ola bilər; belə qeydlər burada ayrıca göstərilir.
            </p>
          </div>
        </div>
      )}

      {m.found && (
        <div className="card" data-reveal>
          <div className="card-title">Prefiks siyahısı</div>
          <input className="input" style={{ maxWidth: 320, marginBottom: 14 }} placeholder="Prefiks üzrə filtr (məs. 3C5A)" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Prefiks üzrə filtr" />
          <div className="prefix-chips">
            {visible.map((p) => (
              <span key={p.prefix} className={`prefix-chip ${p.prefix === m.prefix ? 'current' : ''}`}>
                {p.prefix}
                <small>{p.registry}</small>
              </span>
            ))}
            {!visible.length && <span className="muted">Filtrə uyğun prefiks tapılmadı.</span>}
          </div>
          {!filter && m.relatedCount > LIMIT && (
            <button className="btn btn-sm" style={{ marginTop: 14 }} onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Daha az göstər' : `Hamısını göstər (${m.relatedCount})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
