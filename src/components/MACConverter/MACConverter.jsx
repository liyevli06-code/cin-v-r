import { useMemo, useState } from 'react';
import { formatMac, MAC_FORMATS, parseMac } from '../../utils/macUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import MacField from '../common/MacField.jsx';
import CopyButton from '../common/CopyButton.jsx';
import './MACConverter.css';

export default function MACConverter() {
  const [value, setValue] = useState('3C:5A:B4:12:34:56');
  const [bulk, setBulk] = useState('3C-5A-B4-12-34-56\n0050.5600.0A01\n02:42:ac:11:00:02\n00:1A:2B:3C:4D');
  const [target, setTarget] = useState('dot');
  const [upper, setUpper] = useState(true);

  const parsed = useMemo(() => parseMac(value), [value]);
  const lines = useMemo(() => bulk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => ({ input: l, r: parseMac(l) })), [bulk]);
  const converted = lines.filter((l) => l.r.valid).map((l) => formatMac(l.r.hex, target, upper));

  return (
    <ToolPage title="MAC Converter" phase="Mərhələ 2 · MAC alətləri" description="MAC ünvanını Colon, Hyphen və Dot (Cisco) formatları arasında çevirir. Nəticəni böyük və ya kiçik hərflərlə kopyalamaq mümkündür.">
      <MacField id="conv-mac" value={value} onChange={setValue} issues={value.trim() && !parsed.valid ? parsed.issues : []} examples={[['3C:5A:B4:12:34:56', 'Colon'], ['3C-5A-B4-12-34-56', 'Hyphen'], ['3C5A.B412.3456', 'Dot']]} placeholder="MAC ünvanını istənilən formatda yazın" />

      <div className="card">
        <div className="card-title tool-row" style={{ justifyContent: 'space-between' }}>
          <span>Bütün formatlar</span>
          <label className="conv-case">
            <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /> Böyük hərflər
          </label>
        </div>
        {parsed.valid ? (
          <div className="conv-grid">
            {Object.entries(MAC_FORMATS).map(([k, f]) => {
              const out = formatMac(parsed.hex, k, upper);
              return (
                <div className="conv-item" key={k}>
                  <div className="muted conv-label">{f.label}</div>
                  <div className="conv-value mono">{out}</div>
                  <CopyButton value={out} />
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted">Düzgün MAC ünvanı daxil edin: formatlar burada görünəcək.</p>
        )}
      </div>

      <div className="card">
        <div className="card-title">Toplu çevirmə</div>
        <div className="grid grid-2">
          <div>
            <label className="field-label" htmlFor="conv-bulk">Hər sətirdə bir MAC</label>
            <textarea id="conv-bulk" className="textarea" value={bulk} onChange={(e) => setBulk(e.target.value)} spellCheck={false} />
          </div>
          <div>
            <label className="field-label" htmlFor="conv-target">Hədəf format</label>
            <select id="conv-target" className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
              {Object.entries(MAC_FORMATS).map(([k, f]) => (
                <option key={k} value={k}>{f.label}</option>
              ))}
            </select>
            <div className="conv-out mono">{converted.length ? converted.join('\n') : 'Nəticə yoxdur'}</div>
            <div className="tool-row" style={{ marginTop: 10 }}>
              <CopyButton value={converted.join('\n')} label="Hamısını kopyala" />
              <span className="muted" style={{ fontSize: 13 }}>
                {converted.length} çevrildi{lines.length - converted.length > 0 ? `, ${lines.length - converted.length} yanlış sətir atlandı` : ''}
              </span>
            </div>
          </div>
        </div>
        {lines.some((l) => !l.r.valid) && (
          <div className="notice warn" style={{ marginTop: 14 }}>
            <div>
              <b>Çevrilməyən sətirlər</b>
              <ul>
                {lines.filter((l) => !l.r.valid).map((l, i) => (
                  <li key={i}>
                    <span className="mono">{l.input}</span>: {l.r.issues[0].message}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  );
}
