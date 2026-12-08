import { useEffect, useRef } from 'react';
import './StepList.css';

const ICONS = { transit: '➜', learn: '＋', flood: '⇶', forward: '➔', filter: '⊘', arp: '⇋', route: '⇄', deliver: '✓', drop: '✕', ignore: '–', violation: '⛔', info: 'i' };

/** Simulyasiya addımlarının siyahısı + idarəetmə düymələri. */
export default function StepList({ steps, player, emptyText = 'Hələ addım yoxdur.' }) {
  const { index, playing, next, prev, play, pause, reset, showAll, setIndex } = player;
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current?.querySelector('.step.current');
    if (el && listRef.current) listRef.current.scrollTo({ top: el.offsetTop - 60, behavior: 'smooth' });
  }, [index]);

  return (
    <div className="steplist">
      <div className="steplist-controls">
        <button className="btn btn-sm" onClick={prev} disabled={!steps.length || index < 0}>◀ Geri</button>
        {playing ? (
          <button className="btn btn-sm" onClick={pause}>❚❚ Dayandır</button>
        ) : (
          <button className="btn btn-sm btn-primary" onClick={play} disabled={!steps.length}>▶ Avto oynat</button>
        )}
        <button className="btn btn-sm" onClick={next} disabled={!steps.length || index >= steps.length - 1}>Növbəti addım ▶</button>
        <button className="btn btn-sm" onClick={showAll} disabled={!steps.length}>Hamısını göstər</button>
        <button className="btn btn-sm" onClick={reset} disabled={index < 0}>Başa qayıt</button>
        <span className="muted steplist-count">{steps.length ? `${Math.max(0, index + 1)} / ${steps.length}` : ''}</span>
      </div>
      <ol className="steps" ref={listRef} aria-live="polite">
        {!steps.length && <li className="muted step-empty">{emptyText}</li>}
        {steps.map((s, i) => (
          <li key={i} className={`step t-${s.type} ${s.moved ? 't-moved' : ''} ${i <= index ? 'shown' : 'hidden'} ${i === index ? 'current' : ''}`} onClick={() => setIndex(i)}>
            <span className="step-icon" aria-hidden="true">{ICONS[s.type] || '•'}</span>
            <span className="step-text">{s.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
