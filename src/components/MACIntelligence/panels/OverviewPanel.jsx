import CopyButton from '../../common/CopyButton.jsx';
import BitStrip from '../BitStrip.jsx';
import './Panels.css';

export default function OverviewPanel({ report }) {
  const { identity, hardware, manufacturer, summary, network } = report;
  const attentionClass = summary.attention > 0 ? 'warn' : summary.notes > 0 ? 'info' : 'ok';

  return (
    <div className="panel">
      <div className="grid grid-2">
        <div className="card" data-reveal>
          <div className="card-title">Tam MAC ünvanı</div>
          <div className="big-value mono">{identity.mac}</div>
          <div className="chip-row">
            <span className="chip ok">EUI-48 ✓</span>
            <span className="chip">{identity.inputFormat}</span>
          </div>
          <div className="chip-row">
            <CopyButton value={identity.formats.colon} label="Colon" />
            <CopyButton value={identity.formats.hyphen} label="Hyphen" />
            <CopyButton value={identity.formats.dot} label="Dot" />
          </div>
        </div>

        <div className="card" data-reveal>
          <div className="card-title">İstehsalçı</div>
          <div className="big-value">{identity.vendor || 'Naməlum'}</div>
          <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>
            {identity.vendor
              ? `${identity.registryLabel} · ${identity.ieeeCountry || 'ölkə məlum deyil'}`
              : manufacturer.note || 'IEEE OUI bazasında bu ünvana uyğun istehsalçı tapılmadı.'}
          </p>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card" data-reveal>
          <div className="card-title">Təsnifat</div>
          <div className="chip-row" style={{ marginTop: 0 }}>
            <span className={`chip ${hardware.cast === 'unicast' ? 'ok' : 'info'}`}>{hardware.castLabel}</span>
            <span className={`chip ${hardware.administration === 'universal' ? 'ok' : 'purple'}`}>{hardware.administration === 'universal' ? 'Universal' : 'Locally Administered'}</span>
          </div>
          <div style={{ marginTop: 14 }}>
            <div className="stat-line">
              <span>I/G biti</span>
              <span className="mono">{hardware.igBit}</span>
            </div>
            <div className="stat-line">
              <span>U/L biti</span>
              <span className="mono">{hardware.ulBit}</span>
            </div>
            <div className="stat-line">
              <span>OUI / NIC</span>
              <span className="mono">
                {hardware.oui} / {hardware.nic}
              </span>
            </div>
          </div>
        </div>

        <div className="card" data-reveal>
          <div className="card-title">Təhlükəsizlik xülasəsi</div>
          <span className={`chip ${attentionClass}`}>{summary.headline}</span>
          <p className="muted" style={{ marginTop: 12, fontSize: 13.5 }}>
            Nəticələr ünvanın xüsusiyyətlərini göstərir; sübut olunmamış riskləri real təhlükə kimi təqdim etmirik. Ətraflı: «Security Report».
          </p>
        </div>

        <div className="card" data-reveal>
          <div className="card-title">Şəbəkə məlumatı</div>
          <span className={`chip ${network.source.kind}`}>{network.source.kind === 'none' ? 'Daxil edilməyib' : network.source.kind === 'real' ? 'Real (təqdim olunmuş)' : 'SİMULYASİYA'}</span>
          <div style={{ marginTop: 12 }}>
            <div className="stat-line">
              <span>IP ünvanları</span>
              <span>{network.ips.length || '—'}</span>
            </div>
            <div className="stat-line">
              <span>Switch portları</span>
              <span>{network.ports.length || '—'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card" data-reveal>
        <div className="card-title">48 bitlik quruluş</div>
        <BitStrip hex={hardware.hex} compact />
      </div>
    </div>
  );
}
