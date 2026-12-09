import { useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { downloadBlob, toCsv } from '../../utils/exportUtils.js';
import ToolPage from '../common/ToolPage.jsx';
import './EventTimeline.css';

const KINDS = {
  frame: 'Frame', 'mac-learn': 'MAC öyrənmə', 'mac-move': 'MAC köçürülməsi', switch: 'Switch qərarı', arp: 'ARP', route: 'Marşrut', drop: 'Atılma', security: 'Təhlükəsizlik', info: 'Məlumat', 'mac-change': 'MAC dəyişimi',
};

export default function EventTimeline() {
  const { events, clearEvents, navigate } = useToolkit();
  const [kind, setKind] = useState('');
  const [source, setSource] = useState('');
  const [q, setQ] = useState('');

  const sources = useMemo(() => [...new Set(events.map((e) => e.source))], [events]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...events].reverse().filter((e) => (!kind || e.kind === kind) && (!source || e.source === source) && (!s || e.text.toLowerCase().includes(s)));
  }, [events, kind, source, q]);

  const fmt = (t) => new Date(t).toLocaleTimeString('az');
  const exportCsv = () => downloadBlob(new Blob([toCsv([['Vaxt', 'Mənbə', 'Növ', 'Hadisə', 'Tip'], ...rows.map((e) => [new Date(e.time).toISOString(), e.source, KINDS[e.kind] || e.kind, e.text, 'SİMULYASİYA'])])], { type: 'text/csv;charset=utf-8' }), 'hadise-xetti.csv');
  const exportJson = () => downloadBlob(new Blob([JSON.stringify(rows.map((e) => ({ time: new Date(e.time).toISOString(), source: e.source, kind: e.kind, text: e.text, simulation: true })), null, 2)], { type: 'application/json' }), 'hadise-xetti.json');

  return (
    <ToolPage title="Event Timeline" phase="Mərhələ 4 · Şəbəkə laboratoriyası" description="ARP Simulator, Network Simulator, Topology Builder və Spoofing Simulator-da baş verən hadisələrin xronoloji siyahısı. Bütün hadisələr SİMULYASİYA nəticəsidir; səhifəni yenilədikdə təmizlənir.">
      <div className="card">
        <div className="tool-row">
          <input className="input" style={{ maxWidth: 240 }} placeholder="Mətndə axtar" aria-label="Hadisələrdə axtar" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="input" style={{ maxWidth: 200 }} aria-label="Növ" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Bütün növlər</option>
            {Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select className="input" style={{ maxWidth: 220 }} aria-label="Mənbə" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">Bütün mənbələr</option>
            {sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-sm" onClick={exportCsv} disabled={!rows.length}>CSV</button>
          <button className="btn btn-sm" onClick={exportJson} disabled={!rows.length}>JSON</button>
          <button className="btn btn-sm" onClick={clearEvents} disabled={!events.length}>Təmizlə</button>
        </div>
      </div>
      <div className="card">
        {events.length === 0 ? (
          <div className="notice info"><div>Hələ hadisə yoxdur. Simulyatorlardan birində trafik göndərin.
            <div className="tool-row" style={{ marginTop: 10 }}>
              <button className="btn btn-sm" onClick={() => navigate('simulator')}>Network Simulator</button>
              <button className="btn btn-sm" onClick={() => navigate('arp')}>ARP Analyzer</button>
            </div></div></div>
        ) : (
          <>
            <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>{rows.length} / {events.length} hadisə</div>
            <ol className="tlv">
              {rows.map((e) => (
                <li key={e.id} className={`tlv-item k-${e.kind}`}>
                  <span className="tlv-time mono">{fmt(e.time)}</span>
                  <span className="chip tlv-kind">{KINDS[e.kind] || e.kind}</span>
                  <span className="tlv-text">{e.text}</span>
                  <span className="chip simulation tlv-sim">SİMULYASİYA · {e.source}</span>
                </li>
              ))}
              {!rows.length && <li className="muted">Süzgəcə uyğun hadisə yoxdur.</li>}
            </ol>
          </>
        )}
      </div>
    </ToolPage>
  );
}
