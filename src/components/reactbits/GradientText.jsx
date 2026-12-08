import './GradientText.css';

// React Bits "GradientText" (CSS əsaslı, əlavə paket tələb etmir) – layihəyə uyğunlaşdırılıb.
export default function GradientText({ children, colors = ['#4da3ff', '#9b6dff', '#22d3ee', '#4da3ff'], speed = 8, className = '' }) {
  return (
    <span className={`gradient-text ${className}`} style={{ '--gt-gradient': `linear-gradient(90deg, ${colors.join(', ')})`, '--gt-speed': `${speed}s` }}>
      {children}
    </span>
  );
}
