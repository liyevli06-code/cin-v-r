import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/gsap.js';

let activeLenis = null;

/** Səhifəni yuxarı qaldırır (Lenis varsa onunla). */
export function scrollToTop(immediate = false) {
  if (activeLenis) activeLenis.scrollTo(0, { immediate });
  else window.scrollTo({ top: 0 });
}

/**
 * Lenis yalnız App səviyyəsində, bir dəfə qurulur və GSAP ScrollTrigger ilə sinxronlaşdırılır.
 * Unmount zamanı bütün listener və ticker callback-ləri təmizlənir.
 */
export default function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true });
    activeLenis = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);

    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      if (activeLenis === lenis) activeLenis = null;
      gsap.ticker.lagSmoothing(500, 33); // GSAP-ın standart dəyərləri
    };
  }, []);
}
