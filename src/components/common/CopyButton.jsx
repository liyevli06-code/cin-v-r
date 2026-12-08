import { useEffect, useRef, useState } from 'react';

/** Mətni mübadilə buferinə kopyalayır; brauzer icazə vermirsə köhnə üsula keçir. */
export async function copyText(value) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* köhnə üsula keç */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export default function CopyButton({ value, label = 'Kopyala', className = '' }) {
  const [state, setState] = useState('idle'); // idle | ok | fail
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    const ok = await copyText(value);
    setState(ok ? 'ok' : 'fail');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1800);
  };

  return (
    <button type="button" className={`btn btn-sm ${className}`} onClick={onClick} aria-live="polite">
      {state === 'ok' ? '✓ Kopyalandı' : state === 'fail' ? 'Kopyalana bilmədi' : label}
    </button>
  );
}
