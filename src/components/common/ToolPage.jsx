import { useRef } from 'react';
import useReveal from '../../hooks/useReveal.js';
import './ToolPage.css';

/** Bütün modullar üçün ortaq səhifə qabığı: başlıq + GSAP ScrollTrigger reveal. */
export default function ToolPage({ title, phase, description, children }) {
  const ref = useRef(null);
  useReveal(ref, [], '.tool-body > *');
  return (
    <div className="tool" ref={ref}>
      <header className="tool-head">
        <span className="chip purple">{phase}</span>
        <h1 className="tool-title">{title}</h1>
        {description && <p className="muted tool-desc">{description}</p>}
      </header>
      <div className="tool-body">{children}</div>
    </div>
  );
}
