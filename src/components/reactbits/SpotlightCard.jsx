import { useRef } from 'react';
import './SpotlightCard.css';

// React Bits "SpotlightCard" – siçan izləyən işıq effekti (paketsiz) – layihəyə uyğunlaşdırılıb.
export default function SpotlightCard({ children, className = '', spotlightColor = 'rgba(155, 109, 255, 0.22)', as: Tag = 'div', ...rest }) {
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <Tag ref={ref} onMouseMove={onMove} className={`spotlight-card card ${className}`} style={{ '--spot-color': spotlightColor }} {...rest}>
      {children}
    </Tag>
  );
}
