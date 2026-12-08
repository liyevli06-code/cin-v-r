import { BYTE_ROLES } from '../../../utils/macUtils.js';
import BitStrip from '../BitStrip.jsx';
import CopyButton from '../../common/CopyButton.jsx';
import './Panels.css';

export default function HardwarePanel({ report }) {
  const h = report.hardware;

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Hardware Details</h3>
          <p>MAC ünvanının 48 bitlik quruluşu, hər baytın rolu və I/G, U/L bitlərinin təhlili.</p>
        </div>
      </div>

      <div className="card" data-reveal>
        <div className="card-title">Interaktiv bit xəritəsi</div>
        <BitStrip hex={h.hex} />
      </div>

      <div className="grid grid-2">
        <div className="card" data-reveal>
          <div className="card-title">Binary və Hexadecimal</div>
          <dl className="kv">
            <dt>Hexadecimal</dt>
            <dd className="mono">{h.formats.plain}</dd>
            <dt>Binary (48 bit)</dt>
            <dd className="mono" style={{ wordBreak: 'break-all' }}>
              {h.binaryBytes.join(' ')}
            </dd>
            <dt>Onluq (decimal)</dt>
            <dd className="mono">{h.decimal}</dd>
            <dt>OUI hissəsi (24 bit)</dt>
            <dd className="mono">
              {h.oui} <span className="muted">({h.ouiBinary})</span>
            </dd>
            <dt>Cihaz ID (24 bit)</dt>
            <dd className="mono">
              {h.nic} <span className="muted">({h.nicBinary})</span>
            </dd>
          </dl>
        </div>

        <div className="card" data-reveal>
          <div className="card-title">I/G və U/L bit analizi</div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Bit</th>
                  <th>Dəyər</th>
                  <th>Mənası</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>I/G</td>
                  <td className="mono">{h.igBit}</td>
                  <td>{h.cast === 'unicast' ? 'Unicast (fərdi qəbuledici)' : h.cast === 'broadcast' ? 'Group bit = 1, ünvan Broadcast' : 'Multicast (qrup)'}</td>
                </tr>
                <tr>
                  <td>U/L</td>
                  <td className="mono">{h.ulBit}</td>
                  <td>{h.administrationLabel}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 12, fontSize: 13.5 }}>
            1-ci bayt: <span className="mono">{h.firstByte}</span> = <span className="mono">{h.firstByteBinary}</span>. I/G sağdan 1-ci, U/L sağdan 2-ci bitdir.
          </p>
        </div>
      </div>

      <div className="card" data-reveal>
        <div className="card-title">Hər baytın funksiyası</div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Bayt</th>
                <th>Hex</th>
                <th>Binary</th>
                <th>Hissə</th>
                <th>Funksiya</th>
              </tr>
            </thead>
            <tbody>
              {BYTE_ROLES.map((r) => (
                <tr key={r.index}>
                  <td>{r.title}</td>
                  <td className="mono">{h.bytes[r.index]}</td>
                  <td className="mono">{h.binaryBytes[r.index]}</td>
                  <td>
                    <span className={`chip ${r.part === 'OUI' ? 'info' : 'purple'}`}>{r.part}</span>
                  </td>
                  <td>{r.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.manufacturer.registry && report.manufacturer.registry !== 'MA-L' && (
          <p className="muted" style={{ marginTop: 12, fontSize: 13.5 }}>
            Qeyd: bu ünvan {report.manufacturer.registry} blokuna aiddir ({report.manufacturer.prefixBits} bit); istehsalçıya təyin olunan prefiks 24 bitdən {report.manufacturer.registry === 'MA-M' ? 'uzundur (28 bit)' : 'uzundur (36 bit)'}.
          </p>
        )}
      </div>

      <div className="grid grid-2">
        <div className="card" data-reveal>
          <div className="card-title">Xüsusi MAC ünvanları</div>
          {h.special.length ? (
            <div style={{ display: 'grid', gap: 12 }}>
              {h.special.map((s) => (
                <div key={s.id}>
                  <b>{s.name}</b> <span className={`chip ${s.kind === 'standard' ? 'info' : 'purple'}`}>{s.kind === 'standard' ? 'standart' : 'konvensiya'}</span>
                  <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
                    {s.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Ünvan məlum xüsusi (multicast, protokol, virtual router) siyahısında tapılmadı.</p>
          )}
        </div>

        <div className="card" data-reveal>
          <div className="card-title">Digər yazılış formatları və IPv6</div>
          <dl className="kv">
            <dt>Colon</dt>
            <dd className="mono">{h.formats.colon}</dd>
            <dt>Hyphen</dt>
            <dd className="mono">{h.formats.hyphen}</dd>
            <dt>Dot (Cisco)</dt>
            <dd className="mono">{h.formats.dot}</dd>
            <dt>Modified EUI-64</dt>
            <dd className="mono">{h.ipv6.eui64}</dd>
            <dt>IPv6 link-local</dt>
            <dd className="mono">
              {h.ipv6.linkLocal} <CopyButton value={h.ipv6.linkLocal} />
            </dd>
          </dl>
          <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>
            EUI-64 hesablaması: 3-cü və 4-cü baytlar arasına FF:FE əlavə olunur, U/L biti çevrilir (RFC 4291). Cihaz gizlilik rejimində başqa interfeys identifikatoru istifadə edə bilər.
          </p>
        </div>
      </div>
    </div>
  );
}
