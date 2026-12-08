import { useMemo, useState } from 'react';
import { useToolkit } from '../../../context/ToolkitContext.jsx';
import { getPrefixesForOrg, searchPrefix, searchVendors, REGISTRIES } from '../../../utils/ouiUtils.js';
import './Panels.css';

export default function OuiDatabasePanel({ report }) {
  const { db, dbStatus, dbError, reloadDb } = useToolkit();
  const [vendorQuery, setVendorQuery] = useState('');
  const [prefixQuery, setPrefixQuery] = useState('');
  const [picked, setPicked] = useState(null);

  const vendors = useMemo(() => (db ? searchVendors(db, vendorQuery) : { total: 0, items: [] }), [db, vendorQuery]);
  const prefixResult = useMemo(() => (db && prefixQuery.trim() ? searchPrefix(db, prefixQuery) : null), [db, prefixQuery]);
  const pickedPrefixes = useMemo(() => (db && picked !== null ? getPrefixesForOrg(db, picked.orgIndex) : []), [db, picked]);

  if (!db) {
    return (
      <div className="panel">
        <div className="notice error">
          <div>
            <b>OUI məlumat bazası mövcud deyil.</b>
            <div style={{ marginTop: 4 }}>{dbStatus === 'loading' ? 'Yüklənir…' : dbError}</div>
            {dbStatus === 'error' && (
              <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={reloadDb}>
                Yenidən cəhd et
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const meta = db.meta;
  const m = report?.manufacturer || null;

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>OUI Database</h3>
          <p>Lokal IEEE OUI bazası: istehsalçı və prefiks axtarışı. Baza brauzerə yüklənir, axtarış üçün xarici sorğu göndərilmir.</p>
        </div>
      </div>

      <div className="grid grid-4">
        {['MA-L', 'MA-M', 'MA-S'].map((k) => (
          <div className="card" key={k} data-reveal>
            <div className="card-title">{REGISTRIES[k].label}</div>
            <div className="big-value">{meta.counts[k].toLocaleString('az-AZ')}</div>
            <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{REGISTRIES[k].bits} bitlik prefiks</p>
          </div>
        ))}
        <div className="card" data-reveal>
          <div className="card-title">Baza tarixi</div>
          <div className="big-value" style={{ fontSize: 22 }}>{meta.snapshotDate}</div>
          <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{meta.organizations.toLocaleString('az-AZ')} təşkilat</p>
        </div>
      </div>

      <div className="card" data-reveal>
        <div className="card-title">Mənbə</div>
        <dl className="kv">
          <dt>Qeydiyyat orqanı</dt>
          <dd>{meta.source}</dd>
          <dt>Paylanma</dt>
          <dd className="mono">{meta.distribution}</dd>
          <dt>Cari analiz</dt>
          <dd>
            {!m ? (
              <>Hələ analiz aparılmayıb</>
            ) : m.found ? (
              <>
                <span className="mono">{m.prefix}</span> → {m.name} <span className="chip info">{m.registry}</span>
              </>
            ) : (
              <>Uyğun qeyd yoxdur ({m.status === 'locally-administered' ? 'lokal ünvan' : 'naməlum'})</>
            )}
          </dd>
        </dl>
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
          IEEE-nin ictimai qeydiyyat məlumatı bu layihədə JSON surəti kimi saxlanılır (<span className="mono">public/data/oui-database.json</span>). Yeni qeydiyyatlar üçün baza <span className="mono">scripts/build-oui.mjs</span> ilə yenilənə bilər.
        </p>
      </div>

      <div className="grid grid-2">
        <div className="card" data-reveal>
          <div className="card-title">Prefiks axtarışı</div>
          <label className="field-label" htmlFor="prefix-search">OUI (6, 7 və ya 9 hex)</label>
          <input id="prefix-search" className="input mono" placeholder="məs. 3C:5A:B4" value={prefixQuery} onChange={(e) => setPrefixQuery(e.target.value)} />
          <div style={{ marginTop: 14 }}>
            {prefixQuery.trim() && !prefixResult && <p className="muted">Ən azı 6 hex simvol daxil edin.</p>}
            {prefixResult && (
              <div className={`notice ${prefixResult.found ? 'ok' : 'warn'}`}>
                <div>
                  {prefixResult.found ? (
                    <>
                      <b>{prefixResult.name}</b> <span className="chip info">{prefixResult.registry}</span>
                      <div className="muted" style={{ marginTop: 4 }}>{[prefixResult.address, prefixResult.country].filter(Boolean).join(', ')}</div>
                    </>
                  ) : (
                    <>
                      <b>Naməlum</b>
                      <div style={{ marginTop: 4 }}>{prefixResult.note || 'Bu prefiks bazada tapılmadı.'}</div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card" data-reveal>
          <div className="card-title">İstehsalçı axtarışı</div>
          <label className="field-label" htmlFor="vendor-search">İstehsalçı adı</label>
          <input id="vendor-search" className="input" placeholder="məs. Cisco, Apple, Huawei" value={vendorQuery} onChange={(e) => { setVendorQuery(e.target.value); setPicked(null); }} />
          <div style={{ marginTop: 14, display: 'grid', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
            {vendorQuery.trim().length >= 2 && vendors.total === 0 && <p className="muted">Uyğun istehsalçı tapılmadı.</p>}
            {vendors.items.map((v) => (
              <button key={v.orgIndex} className={`btn ${picked?.orgIndex === v.orgIndex ? 'btn-primary' : ''}`} style={{ justifyContent: 'space-between', textAlign: 'left' }} onClick={() => setPicked(v)}>
                <span>{v.name}</span>
                <span className="chip">{v.prefixCount} prefiks</span>
              </button>
            ))}
            {vendors.total > vendors.items.length && <p className="muted" style={{ fontSize: 13 }}>{vendors.total} nəticədən ilk {vendors.items.length} göstərilir.</p>}
          </div>
        </div>
      </div>

      {picked && (
        <div className="card" data-reveal>
          <div className="card-title">{picked.name}</div>
          <p className="muted" style={{ marginBottom: 12, fontSize: 14 }}>{[picked.address, picked.country].filter(Boolean).join(', ') || 'Ünvan məlumatı yoxdur'}</p>
          <div className="prefix-chips">
            {pickedPrefixes.slice(0, 200).map((p) => (
              <span key={p.prefix} className="prefix-chip">
                {p.prefix}
                <small>{p.registry}</small>
              </span>
            ))}
          </div>
          {pickedPrefixes.length > 200 && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>İlk 200 prefiks göstərilir (cəmi {pickedPrefixes.length}).</p>}
        </div>
      )}
    </div>
  );
}
