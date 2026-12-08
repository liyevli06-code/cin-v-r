import { useToolkit } from '../../../context/ToolkitContext.jsx';
import { buildNetworkContext } from '../../../utils/networkUtils.js';
import './Panels.css';

export default function NetworkPanel({ report }) {
  const { networkInputs } = useToolkit();
  const n = report.network;
  const ctx = buildNetworkContext(networkInputs);
  const sameInputs = ctx.arp.length === n.arpCount && ctx.table.length === n.tableCount;
  const hasData = n.sourceId !== 'none';

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Network Information</h3>
          <p>Brauzer şəbəkənin real məlumatını (ARP, switch cədvəli) özü əldə edə bilmir. Bu bölmə yalnız sizin daxil etdiyiniz mətn əsasında işləyir və məlumat mənbəyi həmişə göstərilir.</p>
        </div>
        <span className={`chip ${n.source.kind}`}>{n.source.label}</span>
      </div>

      {!hasData && (
        <div className="card" data-reveal>
          <div className="empty-state">
            <b>Şəbəkə məlumatı daxil edilməyib</b>
            Analiz formasında «Şəbəkə məlumatları» bölməsinə ARP cədvəli və ya switch MAC Address Table yapışdırın, sonra yenidən analiz edin. Sürətli test üçün SİMULYASİYA nümunəsi də yükləmək olar (real məlumat sayılmır).
          </div>
          <div className="cmd-list" style={{ marginTop: 8 }}>
            <div>ARP cədvəlini almaq üçün (Windows / Linux / macOS):</div>
            <code>arp -a</code>
            <code>ip neigh show</code>
            <div>Cisco switch-də MAC Address Table:</div>
            <code>show mac address-table</code>
          </div>
        </div>
      )}

      {hasData && (
        <>
          {n.source.kind === 'simulation' && (
            <div className="notice warn" data-reveal>
              <div>
                <b>Diqqət: SİMULYASİYA məlumatı.</b> Aşağıdakı ARP/switch qeydləri real şəbəkədən deyil, nümunə kimi hazırlanıb. Nəticələr real cihazlar haqqında fakt kimi qəbul edilməməlidir.
              </div>
            </div>
          )}
          {!sameInputs && (
            <div className="notice info" data-reveal>
              <div>Şəbəkə mətnləri analizdən sonra dəyişdirilib. Hesabat köhnə məlumata əsaslanır; yenilənmək üçün «Analiz et» düyməsini yenidən sıxın.</div>
            </div>
          )}

          <div className="grid grid-3">
            <div className="card" data-reveal>
              <div className="card-title">MAC ↔ IP uyğunluğu</div>
              <div className="big-value mono" style={{ fontSize: 20 }}>
                {n.ips.length ? n.ips.join(', ') : '—'}
              </div>
              <p className="muted" style={{ marginTop: 8, fontSize: 13.5 }}>
                {n.ips.length ? 'Bu MAC ARP cədvəlində göstərilən IP-lərlə əlaqələndirilib.' : 'Bu MAC ARP cədvəlində tapılmadı.'}
              </p>
            </div>
            <div className="card" data-reveal>
              <div className="card-title">Switch portunda öyrənilmə</div>
              <div className="big-value mono" style={{ fontSize: 20 }}>
                {n.ports.length ? n.ports.join(', ') : '—'}
              </div>
              <p className="muted" style={{ marginTop: 8, fontSize: 13.5 }}>
                {n.ports.length ? 'Switch bu MAC-ı göstərilən portda öyrənib (source MAC learning).' : 'Bu MAC switch cədvəlində tapılmadı.'}
              </p>
            </div>
            <div className="card" data-reveal>
              <div className="card-title">Daxil edilmiş qeydlər</div>
              <div className="stat-line">
                <span>ARP qeydləri</span>
                <span>{n.arpCount}</span>
              </div>
              <div className="stat-line">
                <span>Switch qeydləri</span>
                <span>{n.tableCount}</span>
              </div>
              <div className="stat-line">
                <span>Aşkarlanan təkrar/uyğunsuzluq</span>
                <span>{n.anomalies.length}</span>
              </div>
            </div>
          </div>

          {(n.inArpOnly || n.inSwitchOnly) && (
            <div className="notice info" data-reveal>
              <div>{n.inArpOnly ? 'Bu MAC ARP cədvəlində var, lakin switch cədvəlində tapılmadı (başqa switch-də ola bilər və ya qeyd müddəti bitib).' : 'Bu MAC switch cədvəlində var, lakin ARP cədvəlində tapılmadı (IP əlaqəsi başqa cihazda öyrənilmiş ola bilər).'}</div>
            </div>
          )}

          {ctx.arp.length > 0 && (
            <div className="card" data-reveal>
              <div className="card-title">ARP cədvəli</div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>IP</th>
                      <th>MAC</th>
                      <th>Tip</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ctx.arp.map((e, i) => (
                      <tr key={i} className={e.mac === report.hardware.hex ? 'hl' : ''}>
                        <td className="mono">{e.ip}</td>
                        <td className="mono">{e.mac.match(/../g).join(':')}</td>
                        <td>{e.type || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {ctx.arpSkipped.length > 0 && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Oxunmayan sətirlər: {ctx.arpSkipped.map((s) => `${s.line} (${s.reason})`).join('; ')}</p>}
            </div>
          )}

          {ctx.table.length > 0 && (
            <div className="card" data-reveal>
              <div className="card-title">Switch MAC Address Table</div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>VLAN</th>
                      <th>MAC</th>
                      <th>Tip</th>
                      <th>Port</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ctx.table.map((e, i) => (
                      <tr key={i} className={e.mac === report.hardware.hex ? 'hl' : ''}>
                        <td>{e.vlan || '—'}</td>
                        <td className="mono">{e.mac.match(/../g).join(':')}</td>
                        <td>{e.type || '—'}</td>
                        <td className="mono">{e.port}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {ctx.tableSkipped.length > 0 && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Oxunmayan sətirlər: {ctx.tableSkipped.map((s) => `${s.line} (${s.reason})`).join('; ')}</p>}
            </div>
          )}

          <div className="card" data-reveal>
            <div className="card-title">Təkrarlar və uyğunsuzluqlar (bütün məlumat üzrə)</div>
            {n.anomalies.length === 0 ? (
              <p className="muted">Daxil edilmiş məlumatlarda təkrar və ya konflikt aşkarlanmadı.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {n.anomalies.map((a, i) => (
                  <div key={i} className={`notice ${a.severity === 'warn' ? 'warn' : 'info'}`}>
                    <div>
                      <b>{a.title}</b>
                      <div style={{ marginTop: 4 }}>{a.detail}</div>
                      <div className="muted" style={{ marginTop: 4 }}>{a.reason}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
