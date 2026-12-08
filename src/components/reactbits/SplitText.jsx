import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../lib/gsap.js';
import './SplitText.css';

// React Bits "SplitText" ideyası: orijinal GSAP SplitText plugin-i tələb etdiyi üçün simvol bölünməsi React-da edilir.
export default function SplitText({ text, as: Tag = 'span', className = '', delay = 0.025, duration = 0.7 }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('.split-char'),
        { yPercent: 110, opacity: 0, rotateX: -70 },
        { yPercent: 0, opacity: 1, rotateX: 0, duration, ease: 'power4.out', stagger: delay },
      );
    }, el);
    return () => ctx.revert();
  }, [text, delay, duration]);

  return (
    <Tag ref={ref} className={`split-text ${className}`} aria-label={text}>
      {text.split(' ').map((word, wi, arr) => (
        <span className="split-word" key={`${word}-${wi}`} aria-hidden="true">
          {word.split('').map((ch, ci) => (
            <span className="split-mask" key={ci}>
              <span className="split-char">{ch}</span>
            </span>
          ))}
          {wi < arr.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
