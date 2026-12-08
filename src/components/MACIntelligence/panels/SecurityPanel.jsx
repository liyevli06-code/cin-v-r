import './SecurityPanel.css';
import './Panels.css';

const ICON = { ok: '✓', info: 'i', warn: '!' };

export default function SecurityPanel({ report }) {
  const { security, summary } = report;
  const tone = summary.attention > 0 ? 'warn' : summary.notes > 0 ? 'info' : 'ok';

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Security Report</h3>
          <p>Hər yoxlama üçün nəticə, izah və aşkarlanma səbəbi göstərilir. Yoxlamalar ünvanın və təqdim olunmuş şəbəkə məlumatının xüsusiyyətlərini ifadə edir, hücum və ya spoofing sübutu deyil.</p>
        </div>
      </div>

      <div className={`notice ${tone}`} data-reveal>
        <div>
          <b>{summary.headline}</b>
          <div className="muted" style={{ marginTop: 4 }}>
            Diqqət: {summary.attention} · Məlumat qeydi: {summary.notes} · Normal: {security.length - summary.attention - summary.notes}
          </div>
        </div>
      </div>

      <div className="sec-list">
        {security.map((c) => (
          <article key={c.id} className={`sec-item ${c.severity}`} data-reveal>
            <div className="sec-badge" aria-hidden="true">
              {ICON[c.severity]}
            </div>
            <div className="sec-body">
              <header>
                <h4>{c.title}</h4>
                <span className={`chip ${c.severity}`}>{c.label}</span>
              </header>
              <p className="sec-result">{c.result}</p>
              <dl className="sec-detail">
                <dt>İzah</dt>
                <dd>{c.explanation}</dd>
                <dt>Aşkarlanma səbəbi</dt>
                <dd>{c.reason}</dd>
              </dl>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
