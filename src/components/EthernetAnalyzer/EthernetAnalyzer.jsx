import { useMemo, useRef, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { bytesToHex, parseEthernetFrame, parseHexInput, SAMPLE_FRAMES } from '../../utils/frameUtils.js';
import { buildFieldMap, LAYERS } from '../../utils/fieldMap.js';
import { lookupOui } from '../../utils/ouiUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import HexView from '../common/HexView.jsx';
import './EthernetAnalyzer.css';

const MAC_HEX = (m) => m.replace(/:/g, '');

function vendorOf(mac, db) {
  if (!mac || !db) return '—';
  const r = lookupOui(MAC_HEX(mac), db);
  return r.found ? r.name : r.status === 'locally-administered' ? 'Lokal ünvan (OUI tətbiq olunmur)' : r.status === 'unregistered' ? 'Naməlum' : '—';
}

export default function EthernetAnalyzer() {
  const { db } = useToolkit();
  const [text, setText] = useState(bytesToHex(SAMPLE_FRAMES[2].build(true)));
  const [fcsMode, setFcsMode] = useState('auto');
  const [selected, setSelected] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const [fileError, setFileError] = useState(null);
  const fileRef = useRef(null);

  const input = useMemo(() => parseHexInput(text), [text]);
  const parsed = useMemo(() => (input.errors.length ? null : parseEthernetFrame(input.bytes, { fcs: fcsMode })), [input, fcsMode]);
  const fields = useMemo(() => (parsed ? buildFieldMap(input.bytes, parsed) : []), [parsed, input]);
  const sel = fields.find((f) => f.id === selected) || null;
  const usedLayers = [...new Set(fields.map((f) => f.layer))];

  const loadSample = (s, withFcs) => {
    setText(bytesToHex(s.build(withFcs)));
    setSelected(null);
    setFileInfo(null);
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setFileError(null);
    if (f.size > 200_000) return setFileError('Fayl çox böyükdür (maksimum 200 KB).');
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      const asText = new TextDecoder('utf-8', { fatal: false }).decode(buf);
      if (/^[\s0-9a-fA-Fx:,\-]+$/.test(asText) && /[0-9a-fA-F]{2}/.test(asText)) {
        setText(asText.trim());
        setFileInfo(`${f.name}: HEX mətn faylı kimi oxundu.`);
      } else {
        setText(bytesToHex(buf));
        setFileInfo(`${f.name}: ikili (binary) fayl kimi oxundu (${buf.length} bayt).`);
      }
      setSelected(null);
    } catch {
      setFileError('Fayl oxuna bilmədi.');
    }
  };

  return (
    <ToolPage title="Ethernet Frame Analyzer" phase="Mərhələ 3 · Şəbəkə təhlili" description="HEX formatında Ethernet frame-i təhlil edir: Destination MAC, Source MAC, EtherType (və VLAN teqi), Payload və FCS. Natamam və etibarsız frame-lər səbəbi ilə göstərilir.">
      <div className="card">
        <label className="field-label" htmlFor="eth-hex">Frame (HEX)</label>
        <textarea id="eth-hex" className="textarea eth-hex" value={text} onChange={(e) => { setText(e.target.value); setSelected(null); }} spellCheck={false} placeholder="ff ff ff ff ff ff 02 11 22 33 44 55 08 06 ..." aria-invalid={input.errors.length > 0} />
        <div className="tool-row" style={{ marginTop: 12 }}>
          <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>HEX / binary fayl yüklə</button>
          <input ref={fileRef} type="file" hidden onChange={onFile} />
          <label className="eth-fcs">
            FCS:
            <select className="input" value={fcsMode} onChange={(e) => setFcsMode(e.target.value)}>
              <option value="auto">Avtomatik aşkarla</option>
              <option value="yes">Son 4 bayt FCS-dir</option>
              <option value="no">FCS yoxdur</option>
            </select>
          </label>
        </div>
        <div className="tool-row" style={{ marginTop: 12 }}>
          <span className="muted" style={{ fontSize: 13 }}>Nümunələr:</span>
          {SAMPLE_FRAMES.map((s) => (
            <button key={s.id} className="chip example-chip" title={s.description} onClick={() => loadSample(s, false)}>{s.label}</button>
          ))}
          <button className="chip example-chip" onClick={() => loadSample(SAMPLE_FRAMES[0], true)}>ARP Request + FCS</button>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Ayırıcılar (boşluq, «:», «-», «,», «0x») qəbul olunur. Nümunə frame-lər təhsil məqsədlidir və uydurma (lokal) MAC ünvanlarından istifadə edir.</p>
        {fileInfo && <div className="notice info" style={{ marginTop: 12 }}><div>{fileInfo}</div></div>}
        {fileError && <div className="notice error" style={{ marginTop: 12 }}><div>{fileError}</div></div>}
        {input.errors.length > 0 && (
          <div className="notice error" role="alert" style={{ marginTop: 12 }}>
            <div>
              <b>HEX məlumat oxuna bilmədi</b>
              <ul>{input.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          </div>
        )}
        {input.warnings.map((w) => <div key={w} className="notice warn" style={{ marginTop: 12 }}><div>{w}</div></div>)}
      </div>

      {parsed && (
        <>
          <div className="grid grid-4">
            <div className="card"><div className="card-title">Ölçü</div><div className="big-value">{parsed.length}</div><div className="muted">bayt</div></div>
            <div className="card"><div className="card-title">Protokol</div><div className="big-value" style={{ fontSize: 20 }}>{parsed.etherType?.name || (parsed.lengthField !== null ? '802.3 LLC' : '—')}</div><div className="muted mono">{parsed.typeField !== null ? `0x${parsed.typeField.toString(16).padStart(4, '0').toUpperCase()}` : ''}</div></div>
            <div className="card"><div className="card-title">VLAN</div><div className="big-value" style={{ fontSize: 20 }}>{parsed.vlan ? `VLAN ${parsed.vlan.vid}` : 'Teq yoxdur'}</div></div>
            <div className="card"><div className="card-title">FCS</div><div className="big-value" style={{ fontSize: 20 }}>{parsed.fcs.present ? (parsed.fcs.valid ? '✓ düzgün' : '✕ yanlış') : 'yoxdur'}</div></div>
          </div>

          {parsed.errors.length > 0 && (
            <div className="notice error" role="alert"><div><b>Etibarsız / natamam frame</b><ul>{parsed.errors.map((e) => <li key={e}>{e}</li>)}</ul></div></div>
          )}
          {parsed.warnings.length > 0 && (
            <div className="notice warn"><div><b>Xəbərdarlıqlar</b><ul>{parsed.warnings.map((e) => <li key={e}>{e}</li>)}</ul></div></div>
          )}
          {parsed.notes.length > 0 && (
            <div className="notice info"><div><b>Qeydlər</b><ul>{parsed.notes.map((e) => <li key={e}>{e}</li>)}</ul></div></div>
          )}

          {parsed.dest && (
            <div className="card">
              <div className="card-title">Ethernet başlığı</div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Sahə</th><th>Dəyər</th><th>Əlavə</th></tr></thead>
                  <tbody>
                    <tr><td>Destination MAC</td><td className="mono">{parsed.dest}</td><td>{parsed.dest === 'FF:FF:FF:FF:FF:FF' ? 'Broadcast' : parseInt(parsed.dest.slice(0, 2), 16) & 1 ? 'Multicast' : vendorOf(parsed.dest, db)}</td></tr>
                    {parsed.src && <tr><td>Source MAC</td><td className="mono">{parsed.src}</td><td>{vendorOf(parsed.src, db)}</td></tr>}
                    {parsed.vlan && <tr><td>802.1Q teqi</td><td className="mono">VLAN {parsed.vlan.vid}, PCP {parsed.vlan.pcp}, DEI {parsed.vlan.dei}</td><td>TPID 0x{parsed.vlan.tpid.toString(16).toUpperCase()}</td></tr>}
                    {parsed.typeField !== null && <tr><td>{parsed.lengthField !== null ? 'Length' : 'EtherType'}</td><td className="mono">0x{parsed.typeField.toString(16).padStart(4, '0').toUpperCase()}</td><td>{parsed.etherType?.name || (parsed.lengthField !== null ? `${parsed.lengthField} bayt (IEEE 802.3)` : 'Etibarsız')}</td></tr>}
                    <tr><td>Payload</td><td className="mono">{parsed.payload.length} bayt</td><td>{parsed.payload.length ? <span className="mono">{bytesToHex(parsed.payload.slice(0, 12))}{parsed.payload.length > 12 ? ' …' : ''}</span> : '—'}</td></tr>
                    <tr><td>FCS</td><td className="mono">{parsed.fcs.present ? `0x${parsed.fcs.value.toString(16).padStart(8, '0').toUpperCase()}` : 'yoxdur'}</td><td>{parsed.fcs.present ? `Hesablanan: 0x${parsed.fcs.calc.toString(16).padStart(8, '0').toUpperCase()} · ${parsed.fcs.valid ? 'uyğundur' : 'UYĞUN DEYİL'}` : 'Frame-də FCS aşkarlanmadı'}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {parsed.ok && (
            <>
              <div className="card">
                <div className="card-title">Rənglənmiş HEX görünüşü</div>
                <div className="layer-legend">
                  {usedLayers.map((l) => <span key={l} className={`chip ${LAYERS[l].cls}`}>{LAYERS[l].label}</span>)}
                </div>
                <HexView bytes={input.bytes} fields={fields} selectedId={selected} onSelect={(f) => setSelected(f.id)} />
                <div className="field-detail" aria-live="polite">
                  {sel ? (
                    <>
                      <b>{sel.label}</b> <span className="mono muted">· bayt {sel.start}–{sel.end - 1}</span>
                      <div className="mono" style={{ marginTop: 6, fontSize: 17 }}>{sel.value}</div>
                      <p>{sel.explain}</p>
                    </>
                  ) : (
                    <p className="muted">Hər hansı baytı seçin: sahənin adı, dəyəri və izahı burada görünəcək.</p>
                  )}
                </div>
              </div>

              {parsed.arp && (
                <div className="card">
                  <div className="card-title">ARP məzmunu</div>
                  {!parsed.arp.ok ? (
                    <div className="notice error"><div>{parsed.arp.issues.join(' ')}</div></div>
                  ) : (
                    <>
                      <span className="chip purple">{parsed.arp.fields.operName}</span>
                      <dl className="kv" style={{ marginTop: 12 }}>
                        <dt>Sender MAC / IP</dt><dd className="mono">{parsed.arp.fields.sha} / {parsed.arp.fields.spa}</dd>
                        <dt>Target MAC / IP</dt><dd className="mono">{parsed.arp.fields.tha} / {parsed.arp.fields.tpa}</dd>
                      </dl>
                      {parsed.arp.fields.notes.map((n) => <p key={n} className="muted" style={{ marginTop: 8, fontSize: 13.5 }}>{n}</p>)}
                      {parsed.arp.issues.map((n) => <p key={n} className="muted" style={{ marginTop: 8, fontSize: 13.5, color: 'var(--warn)' }}>{n}</p>)}
                    </>
                  )}
                </div>
              )}

              {parsed.ipv4 && (
                <div className="card">
                  <div className="card-title">IPv4 məzmunu</div>
                  {!parsed.ipv4.ok ? (
                    <div className="notice error"><div>{parsed.ipv4.error}</div></div>
                  ) : (
                    <>
                      <dl className="kv">
                        <dt>Source → Destination</dt><dd className="mono">{parsed.ipv4.src} → {parsed.ipv4.dst}</dd>
                        <dt>Protokol</dt><dd>{parsed.ipv4.protoName} ({parsed.ipv4.proto}){parsed.ipv4.icmp ? ` · ${parsed.ipv4.icmp.typeName}` : ''}{parsed.ipv4.ports ? ` · port ${parsed.ipv4.ports.src} → ${parsed.ipv4.ports.dst}` : ''}</dd>
                        <dt>TTL / uzunluq</dt><dd>{parsed.ipv4.ttl} / {parsed.ipv4.totalLength} bayt</dd>
                        <dt>Header checksum</dt><dd>{parsed.ipv4.checksumValid ? '✓ düzgün' : '✕ yanlış'}</dd>
                      </dl>
                      {parsed.ipv4.issues.map((n) => <p key={n} style={{ marginTop: 8, fontSize: 13.5, color: 'var(--warn)' }}>{n}</p>)}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </ToolPage>
  );
}
