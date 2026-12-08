import { useLayoutEffect } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/gsap.js';

/**
 * Konteyner daxilindəki (standart: [data-reveal]) elementləri ScrollTrigger ilə növbə-növbə göstərir.
 * gsap.context istifadə olunur: cleanup zamanı bütün animasiya və trigger-lər geri qaytarılır.
 */
export default function useReveal(ref, deps = [], selector = '[data-reveal]') {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray(selector, root);
      if (!items.length) return;
      gsap.set(items, { autoAlpha: 0, y: 26 });
      ScrollTrigger.batch(items, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', overwrite: true }),
      });
    }, root);

    ScrollTrigger.refresh();
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
