import './ShinyText.css';

// React Bits "ShinyText" (CSS əsaslı, əlavə paket tələb etmir) – layihəyə uyğunlaşdırılıb.
export default function ShinyText({ text, speed = 4, disabled = false, className = '' }) {
  return (
    <span className={`shiny-text ${disabled ? 'disabled' : ''} ${className}`} style={{ '--shiny-duration': `${speed}s` }}>
      {text}
    </span>
  );
}
