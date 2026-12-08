import { useState } from 'react';
import { exportCsv, exportJson, exportPdf, reportToJson } from '../../../utils/exportUtils.js';
import './Panels.css';

export default function ExportPanel({ report }) {
  const [status, setStatus] = useState(null); // { type, text }
  const [busy, setBusy] = useState(false);

  const run = async (label, fn) => {
    setBusy(true);
    setStatus(null);
    try {
      await fn();
      setStatus({ type: 'ok', text: `${label} faylı hazırlandı və yükləmə başladıldı.` });
    } catch (err) {
      setStatus({ type: 'error', text: `${label} ixracı alınmadı: ${err?.message || 'naməlum xəta'}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Export Report</h3>
          <p>Hesabatda MAC ünvanı, istehsalçı, texniki analiz, təhlükəsizlik nəticələri və məlumat mənbələri yer alır.</p>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card" data-reveal>
          <div className="card-title">PDF hesabat</div>
          <p className="muted" style={{ fontSize: 14, minHeight: 66 }}>Çoxsəhifəli A4 hesabat. Azərbaycan hərfləri düzgün göstərilir; mətn şəkil kimi yerləşdirilir (kopyalanmır).</p>
          <button className="btn btn-primary" disabled={busy} onClick={() => run('PDF', () => exportPdf(report))}>
            {busy ? 'Hazırlanır…' : 'PDF yüklə'}
          </button>
        </div>
        <div className="card" data-reveal>
          <div className="card-title">JSON</div>
          <p className="muted" style={{ fontSize: 14, minHeight: 66 }}>Maşın tərəfindən oxunan tam məlumat: identity, hardware, manufacturer, security, network və mənbələr.</p>
          <button className="btn" disabled={busy} onClick={() => run('JSON', () => exportJson(report))}>
            JSON yüklə
          </button>
        </div>
        <div className="card" data-reveal>
          <div className="card-title">CSV</div>
          <p className="muted" style={{ fontSize: 14, minHeight: 66 }}>Excel-də açılan cədvəl (Bölmə / Sahə / Dəyər). Formula inyeksiyasına qarşı qorunur.</p>
          <button className="btn" disabled={busy} onClick={() => run('CSV', () => exportCsv(report))}>
            CSV yüklə
          </button>
        </div>
      </div>

      {status && (
        <div className={`notice ${status.type}`} role="status">
          <div>{status.text}</div>
        </div>
      )}

      <div className="card" data-reveal>
        <div className="card-title">JSON önizləmə</div>
        <pre className="mono" style={{ margin: 0, maxHeight: 340, overflow: 'auto', fontSize: 12.5, color: '#cdd5f5', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {reportToJson(report)}
        </pre>
      </div>
    </div>
  );
}
