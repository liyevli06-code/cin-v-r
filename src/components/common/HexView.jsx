import { useMemo } from 'react';
import './HexView.css';

const ascii = (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '·');

/** Rənglənmiş HEX dump. Sahəyə klikləmək onu seçir. */
export default function HexView({ bytes, fields, selectedId, onSelect }) {
  const owner = useMemo(() => {
    const m = new Array(bytes.length).fill(null);
    fields.forEach((f) => {
      for (let i = f.start; i < f.end && i < m.length; i++) m[i] = f;
    });
    return m;
  }, [bytes, fields]);

  const rows = [];
  for (let off = 0; off < bytes.length; off += 16) rows.push(off);

  return (
    <div className="hexview mono" role="group" aria-label="HEX dump">
      {rows.map((off) => (
        <div className="hex-row" key={off}>
          <span className="hex-off">{off.toString(16).padStart(4, '0')}</span>
          <span className="hex-bytes">
            {bytes.slice(off, off + 16).map((b, i) => {
              const f = owner[off + i];
              return (
                <button
                  type="button"
                  key={i}
                  className={`hex-b ${f ? `l-${f.layer}` : ''} ${f && f.id === selectedId ? 'sel' : ''} ${i === 7 ? 'gap' : ''}`}
                  onClick={() => f && onSelect?.(f)}
                  title={f ? `${f.label}: ${f.value}` : ''}
                  tabIndex={f ? 0 : -1}
                >
                  {b.toString(16).padStart(2, '0').toUpperCase()}
                </button>
              );
            })}
          </span>
          <span className="hex-ascii">{bytes.slice(off, off + 16).map(ascii).join('')}</span>
        </div>
      ))}
    </div>
  );
}
