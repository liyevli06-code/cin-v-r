import { useEffect, useRef, useState } from 'react';
import { gsap } from '../../lib/gsap.js';
import { getBits } from '../../utils/macUtils.js';
import './BitStrip.css';

const bitRole = (i) => {
  if (i === 7) return { key: 'ig', title: 'I/G biti (Individual/Group)', text: '1-ci baytın ən az əhəmiyyətli biti. 0 = unicast (tək qəbuledici), 1 = multicast/broadcast (qrup). Ethernet-də məlumat bit-bit göndərildikdə ilk ötürülən bitdir.' };
  if (i === 6) return { key: 'ul', title: 'U/L biti (Universal/Local)', text: '0 = ünvan IEEE-nin təyin etdiyi qlobal unikal OUI əsasındadır, 1 = ünvan lokal olaraq (proqram/administrator/OS) təyin edilib.' };
  if (i < 24) return { key: 'oui', title: 'OUI biti', text: 'İlk 24 bitin bir hissəsi: IEEE tərəfindən istehsalçıya verilən Organizationally Unique Identifier.' };
  return { key: 'nic', title: 'NIC-specific biti', text: 'Son 24 bit: istehsalçının özünün təyin etdiyi cihaz/interfeys identifikatoru.' };
};

/** 48 bitlik MAC quruluşunu göstərir. Hər bitə klikləmək izah açır. */
export default function BitStrip({ hex, compact = false, onFlip = null }) {
  const bits = getBits(hex);
  const [selected, setSelected] = useState(null);
  const infoRef = useRef(null);

  useEffect(() => {
    if (selected === null || !infoRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(infoRef.current, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' });
    }, infoRef);
    return () => ctx.revert();
  }, [selected]);

  const role = selected === null ? null : bitRole(selected);

  return (
    <div className={`bitstrip ${compact ? 'compact' : ''}`}>
      <div className="bitstrip-legend">
        <span className="chip info">OUI (24 bit)</span>
        <span className="chip purple">NIC (24 bit)</span>
        <span className="chip warn">I/G · U/L (1-ci bayt)</span>
      </div>
      <div className="bitstrip-bytes" role="group" aria-label="48 bitlik MAC quruluşu">
        {Array.from({ length: 6 }, (_, b) => (
          <div className={`bitstrip-byte ${b < 3 ? 'oui' : 'nic'}`} key={b}>
            <div className="bitstrip-hex mono">{hex.slice(b * 2, b * 2 + 2)}</div>
            <div className="bitstrip-bits">
              {bits.slice(b * 8, b * 8 + 8).map((bit, p) => {
                const i = b * 8 + p;
                const special = i === 6 || i === 7;
                return (
                  <button
                    type="button"
                    key={i}
                    className={`bit mono ${bit ? 'one' : 'zero'} ${special ? 'special' : ''} ${selected === i ? 'selected' : ''}`}
                    onClick={() => setSelected(i)}
                    aria-label={`Bit ${i + 1}: ${bit}. ${bitRole(i).title}`}
                    aria-pressed={selected === i}
                  >
                    {bit}
                  </button>
                );
              })}
            </div>
            <div className="bitstrip-byte-label">bayt {b + 1}</div>
          </div>
        ))}
      </div>
      <div className="bitstrip-info" aria-live="polite">
        {role ? (
          <div ref={infoRef} className={`bitstrip-info-card ${role.key}`}>
            <b>
              {role.title} · mövqe {selected + 1}/48 (bayt {Math.floor(selected / 8) + 1}, bit {(selected % 8) + 1}) = <span className="mono">{bits[selected]}</span>
            </b>
            <p>{role.text}</p>
            {onFlip && (
              <button type="button" className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => onFlip(selected)}>
                Bu biti çevir ({bits[selected]} → {bits[selected] ? 0 : 1})
              </button>
            )}
          </div>
        ) : (
          <p className="muted bitstrip-hint">Bitə klikləyin: funksiyasının izahı burada açılacaq.</p>
        )}
      </div>
    </div>
  );
}
