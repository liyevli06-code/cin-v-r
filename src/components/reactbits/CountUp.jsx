import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../lib/gsap.js';
import './CountUp.css';

// React Bits "CountUp" ideyası: orijinal framer-motion tələb etdiyi üçün GSAP ilə yenidən yazılıb.
export default function CountUp({ to, duration = 1.6, separator = ' ', className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator);
    if (prefersReducedMotion()) {
      el.textContent = fmt(to);
      return undefined;
    }
    const state = { v: 0 };
    const ctx = gsap.context(() => {
      gsap.to(state, { v: to, duration, ease: 'power2.out', onUpdate: () => (el.textContent = fmt(state.v)) });
    });
    return () => ctx.revert();
  }, [to, duration, separator]);

  return <span ref={ref} className={`count-up ${className}`}>0</span>;
}
