import { useState } from 'react';
import ToolPage from '../common/ToolPage.jsx';
import './MACvsIP.css';

const OSI = [
  { n: 7, name: 'Application', ex: 'HTTP, DNS, DHCP' },
  { n: 6, name: 'Presentation', ex: 'TLS, kodlaşdırma' },
  { n: 5, name: 'Session', ex: 'Sessiya idarəsi' },
  { n: 4, name: 'Transport', ex: 'TCP, UDP (portlar)' },
  { n: 3, name: 'Network', ex: 'IP ünvanı, router, ICMP', hl: 'ip' },
  { n: 2, name: 'Data Link', ex: 'MAC ünvanı, Ethernet, switch, ARP', hl: 'mac' },
  { n: 1, name: 'Physical', ex: 'Kabel, Wi-Fi siqnalı, bitlər' },
];

const ROWS = [
  ['OSI qatı', '2-ci qat (Data Link)', '3-cü qat (Network)'],
  ['Uzunluq', '48 bit (6 bayt)', 'IPv4: 32 bit · IPv6: 128 bit'],
  ['Yazılış', '3C:5A:B4:12:34:56 (hex)', '192.168.1.10 (onluq, nöqtəli)'],
  ['Kim təyin edir', 'İstehsalçı (OUI) / proqram', 'Administrator, DHCP, provayder'],
  ['Əhatə dairəsi', 'Yalnız eyni lokal şəbəkə seqmenti (L2)', 'Qlobal marşrutlaşdırma (şəbəkələr arası)'],
  ['Hop-lar zamanı', 'Hər hop-da dəyişir', 'Uçdan uca eyni qalır (NAT olmadan)'],
  ['Hierarxiya', 'Yoxdur (yalnız OUI/NIC bölgüsü)', 'Var: şəbəkə hissəsi + host hissəsi'],
  ['Dəyişdirilməsi', 'Proqram ilə dəyişdirilə bilər, adətən cihaza bağlıdır', 'Şəbəkəyə görə dəyişir (başqa şəbəkədə başqa IP)'],
  ['İstifadə edən cihaz', 'Switch, şəbəkə kartı', 'Router, host'],
  ['Əlaqə protokolu', 'ARP: IP → MAC', 'DNS: ad → IP'],
];

const HOPS = [
  { title: '1-ci hop: PC A → Router (LAN 1)', srcMac: '02:AA:00:00:00:0A', dstMac: '02:BB:00:00:00:01', ttl: 64, note: 'PC A hədəf IP başqa şəbəkədə olduğu üçün frame-i default gateway-in (router) MAC ünvanına göndərir.' },
  { title: '2-ci hop: Router → PC B (LAN 2)', srcMac: '02:BB:00:00:00:02', dstMac: '02:CC:00:00:00:0B', ttl: 63, note: 'Router Ethernet başlığını yenidən yazır: source MAC routerin 2-ci interfeysinin, destination MAC isə PC B-nin MAC-ıdır. IP ünvanlar dəyişməyib, yalnız TTL 1 azalıb.' },
];
const IPS = { src: '192.168.1.10', dst: '10.0.0.20' };

export default function MACvsIP() {
  const [hop, setHop] = useState(0);
  const prev = hop > 0 ? HOPS[hop - 1] : null;
  const h = HOPS[hop];
  const changed = (key) => (prev && prev[key] !== h[key] ? 'changed' : '');

  return (
    <ToolPage title="MAC vs IP" phase="Mərhələ 2 · MAC alətləri" description="MAC və IP ünvanlarının OSI modelindəki rolu, fərqləri, təyinatı və praktiki istifadəsi. Router-dən keçən paketdə hansı ünvanların dəyişdiyini interaktiv görün.">
      <div className="grid grid-2">
        <div className="card">
          <div className="card-title">OSI modelində yeri</div>
          <div className="osi">
            {OSI.map((l) => (
              <div key={l.n} className={`osi-layer ${l.hl || ''}`}>
                <span className="osi-n">{l.n}</span>
                <span className="osi-name">{l.name}</span>
                <span className="osi-ex">{l.ex}</span>
                {l.hl === 'mac' && <span className="chip info">MAC</span>}
                {l.hl === 'ip' && <span className="chip purple">IP</span>}
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Əsas fikir</div>
          <p>
            <b>MAC ünvanı</b> eyni lokal şəbəkədə «frame-i hansı şəbəkə kartına verək?» sualına cavab verir. <b>IP ünvanı</b> isə şəbəkələr arasında «paket hansı şəbəkəyə və hosta getsin?» sualına cavab verir.
          </p>
          <p className="muted" style={{ marginTop: 12 }}>Analogiya: IP ünvanı poçt ünvanıdır (şəhər, küçə, ev), MAC ünvanı isə evdə yaşayan şəxsin şəxsiyyət nömrəsidir. Məktub şəhərlər arasında ünvana görə gedir, son mərhələdə isə konkret şəxsə verilir.</p>
          <div className="chip-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <span className="chip info">MAC: «kim?» (L2)</span>
            <span className="chip purple">IP: «harada?» (L3)</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Texniki müqayisə</div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Xüsusiyyət</th>
                <th><span className="chip info">MAC ünvanı</span></th>
                <th><span className="chip purple">IP ünvanı</span></th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([k, a, b]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Praktiki nümunə: paket router-dən keçir</div>
        <p className="muted" style={{ marginBottom: 14 }}>PC A (192.168.1.10) PC B-yə (10.0.0.20) məlumat göndərir. Hop-lar arasında keçin: yalnız MAC ünvanların və TTL-in dəyişdiyini, IP ünvanların isə eyni qaldığını görəcəksiniz.</p>
        <div className="tool-row" style={{ marginBottom: 16 }}>
          {HOPS.map((x, i) => (
            <button key={i} className={`btn btn-sm ${hop === i ? 'btn-primary' : ''}`} onClick={() => setHop(i)}>{i + 1}-ci hop</button>
          ))}
        </div>
        <div className="hop">
          <div className="hop-title">{h.title}</div>
          <div className="hop-grid">
            <div className="hop-layer mac">
              <div className="hop-layer-title">Ethernet başlığı (L2, MAC)</div>
              <div className={`hop-field ${changed('srcMac')}`}><span>Source MAC</span><b className="mono">{h.srcMac}</b></div>
              <div className={`hop-field ${changed('dstMac')}`}><span>Destination MAC</span><b className="mono">{h.dstMac}</b></div>
            </div>
            <div className="hop-layer ip">
              <div className="hop-layer-title">IP başlığı (L3, IP)</div>
              <div className="hop-field"><span>Source IP</span><b className="mono">{IPS.src}</b></div>
              <div className="hop-field"><span>Destination IP</span><b className="mono">{IPS.dst}</b></div>
              <div className={`hop-field ${changed('ttl')}`}><span>TTL</span><b className="mono">{h.ttl}</b></div>
            </div>
          </div>
          <p className="hop-note">{h.note}</p>
          {prev && <p className="muted" style={{ fontSize: 13 }}>Rənglə işıqlandırılan sahələr əvvəlki hop-a nəzərən dəyişib.</p>}
        </div>
      </div>

      <div className="grid grid-3">
        {[
          ['ARP', 'Cihaz hədəf IP-nin MAC ünvanını bilmir və ARP Request-i broadcast MAC (FF:FF:FF:FF:FF:FF) ilə göndərir. Bu, IP və MAC-ın birlikdə necə işlədiyini göstərir.'],
          ['ping', 'ping IP ünvana göndərilir, lakin eyni şəbəkədə real frame hədəf MAC ilə göndərilir. MAC ARP ilə tapılır.'],
          ['DHCP', 'Cihazın hələ IP-si yoxdur. O, DHCP Discover-i broadcast ünvana göndərir; yalnız MAC ünvanı ilə tanınır.'],
        ].map(([t, d]) => (
          <div className="card" key={t}>
            <div className="card-title">Nümunə: {t}</div>
            <p style={{ fontSize: 14 }}>{d}</p>
          </div>
        ))}
      </div>
    </ToolPage>
  );
}
