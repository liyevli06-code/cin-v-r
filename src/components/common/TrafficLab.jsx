import { useEffect, useMemo, useState } from 'react';
import { useToolkit } from '../../context/ToolkitContext.jsx';
import { fmtMac, newState, runTraffic, stepsToEvents, validateTopology } from '../../utils/netEngine.js';
import useStepPlayer from '../../hooks/useStepPlayer.js';
import NetworkCanvas from '../NetworkCanvas/NetworkCanvas.jsx';
import StepList from './StepList.jsx';
import './TrafficLab.css';

const MODES = [
  ['data', 'Məlumat göndər (unicast)'],
  ['ping', 'Ping (ICMP)'],
  ['broadcast', 'Broadcast'],
  ['arp', 'Yalnız ARP'],
];

/**
 * Ortaq simulyasiya paneli: kətan + trafik idarəsi + addımlar + MAC/ARP cədvəlləri.
 * Simulyasiya vəziyyəti (MAC cədvəlləri, ARP cache, port security) `state`-də saxlanılır.
 * canvasProps: redaktə üçün əlavə (onMove, onSelect, selectedId, connectFrom, onLinkClick).
 */
export default function TrafficLab({ topo, state, setState, source, canvasProps = {}, resetKey = 0, extraControls = null }) {
  const { addEvents } = useToolkit();
  const senders = topo.devices.filter((d) => d.type !== 'switch');
  const [mode, setMode] = useState('ping');
  const [src, setSrc] = useState(senders[0]?.id || '');
  const [dst, setDst] = useState(senders[1]?.id || '');
  const [steps, setSteps] = useState([]);
  const [prev, setPrev] = useState(null);
  const [result, setResult] = useState(null);
  const player = useStepPlayer(steps.length, { interval: 1500 });

  // seçilmiş cihaz silinibsə yenidən seç
  useEffect(() => {
    if (!senders.some((d) => d.id === src)) setSrc(senders[0]?.id || '');
    if (!senders.some((d) => d.id === dst) || dst === src) setDst(senders.find((d) => d.id !== src)?.id || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topo.devices.length, src]);

  useEffect(() => {
    setSteps([]);
    setResult(null);
    setPrev(null);
    player.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const problems = useMemo(() => validateTopology(topo).filter((p) => p.severity === 'error'), [topo]);
  const needDst = mode !== 'broadcast';
  const canRun = problems.length === 0 && src && (!needDst || (dst && dst !== src));

  const run = () => {
    const r = runTraffic(topo, state, { mode, src, dst });
    setPrev(state);
    setSteps(r.steps);
    setResult(r);
    setState(r.state);
    player.reset();
    if (r.steps.length) addEvents(source, stepsToEvents(r.steps, source));
  };

  const resetAll = () => {
    setState((s) => ({ ...newState(), portSecurity: s.portSecurity }));
    setSteps([]);
    setResult(null);
    setPrev(null);
    player.reset();
  };

  const cur = player.index >= 0 ? steps[player.index] : null;
  const view = !steps.length ? state : cur ? cur.snap : prev || newState();
  const packet = useMemo(() => (cur && cur.type === 'transit' ? { key: `${player.index}-${steps.length}`, from: cur.from, to: cur.to, kind: cur.kind } : null), [cur, player.index, steps.length]);
  const switches = topo.devices.filter((d) => d.type === 'switch');
  const hosts = topo.devices.filter((d) => d.type !== 'switch');

  return (
    <div className="tl">
      <div className="card tl-canvas">
        <div className="tool-row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="card-title" style={{ margin: 0 }}>Virtual şəbəkə</div>
          <span className="chip simulation">SİMULYASİYA</span>
        </div>
        <NetworkCanvas topo={topo} packet={packet} activeId={cur?.from} {...canvasProps} />
        {extraControls}
      </div>

      <div className="card">
        <div className="card-title">Trafik göndər</div>
        <div className="grid grid-3">
          <div><label className="field-label" htmlFor="tl-mode">Növ</label>
            <select id="tl-mode" className="input" value={mode} onChange={(e) => setMode(e.target.value)}>{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label className="field-label" htmlFor="tl-src">Göndərən</label>
            <select id="tl-src" className="input" value={src} onChange={(e) => setSrc(e.target.value)}>{senders.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.interfaces[0]?.ip})</option>)}</select></div>
          {needDst && (
            <div><label className="field-label" htmlFor="tl-dst">Qəbul edən</label>
              <select id="tl-dst" className="input" value={dst} onChange={(e) => setDst(e.target.value)}>{senders.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.interfaces[0]?.ip})</option>)}</select></div>
          )}
        </div>
        <div className="tool-row" style={{ marginTop: 14 }}>
          <button className="btn btn-primary" onClick={run} disabled={!canRun}>Göndər</button>
          <button className="btn" onClick={resetAll}>MAC/ARP cədvəllərini sıfırla</button>
          {switches.length > 0 && (
            <label className="tl-check"><input type="checkbox" checked={switches.every((s) => state.portSecurity[s.id])} onChange={(e) => setState((s) => ({ ...s, portSecurity: Object.fromEntries(switches.map((sw) => [sw.id, e.target.checked])) }))} /> Port Security (MAC köçürülməsini blokla)</label>
          )}
        </div>
        {problems.length > 0 && <div className="notice error" style={{ marginTop: 12 }} role="alert"><ul>{problems.map((p) => <li key={p.text}>{p.text}</li>)}</ul></div>}
        {needDst && dst === src && <p className="notice warn" style={{ marginTop: 12 }}>Göndərən və qəbul edən fərqli olmalıdır.</p>}
        {result && <div className={`notice ${result.ok ? 'ok' : 'error'}`} style={{ marginTop: 12 }}><div>{result.summary}</div></div>}
      </div>

      <div className="grid grid-2">
        <div className="card"><div className="card-title">Addım-addım izah</div><StepList steps={steps} player={player} emptyText="«Göndər» düyməsini basın." /></div>
        <div className="card">
          <div className="card-title">MAC Address Table</div>
          {switches.map((sw) => {
            const t = view.macTables[sw.id] || [];
            return (
              <div key={sw.id} style={{ marginBottom: 12 }}>
                <b>{sw.name}</b>
                {t.length ? (
                  <div className="table-wrap" style={{ marginTop: 6 }}>
                    <table className="table"><thead><tr><th>MAC</th><th>Port</th></tr></thead>
                      <tbody>{t.map((e) => <tr key={e.mac} className={cur?.mac === e.mac && cur?.from === sw.id ? 'tl-hl' : ''}><td className="mono">{fmtMac(e.mac)}</td><td className="mono">{e.port}</td></tr>)}</tbody></table>
                  </div>
                ) : <p className="muted" style={{ fontSize: 13 }}>Boşdur: switch hələ heç nə öyrənməyib.</p>}
              </div>
            );
          })}
          {!switches.length && <p className="muted">Şəbəkədə switch yoxdur.</p>}
          <div className="card-title" style={{ marginTop: 14 }}>ARP cache-lər</div>
          {hosts.map((h) => {
            const rows = Object.entries(view.arp[h.id] || {});
            return (
              <div key={h.id} style={{ marginBottom: 8 }}>
                <b>{h.name}</b>{' '}
                {rows.length ? rows.map(([ip, mac]) => <span key={ip} className="chip mono" style={{ marginRight: 6 }}>{ip} → {fmtMac(mac)}</span>) : <span className="muted" style={{ fontSize: 13 }}>boşdur</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
