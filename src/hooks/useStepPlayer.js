import { useCallback, useEffect, useRef, useState } from 'react';

/** Addım-addım oynatma: əl ilə (next/prev) və ya avtomatik (play). Unmount zamanı timer təmizlənir. */
export default function useStepPlayer(length, { interval = 1400 } = {}) {
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!playing) return undefined;
    timer.current = setTimeout(() => {
      setIndex((i) => {
        if (i + 1 >= length) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, interval);
    return () => clearTimeout(timer.current);
  }, [playing, index, length, interval]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(-1);
  }, []);
  const next = useCallback(() => setIndex((i) => Math.min(length - 1, i + 1)), [length]);
  const prev = useCallback(() => setIndex((i) => Math.max(-1, i - 1)), []);
  const play = useCallback(() => {
    setIndex((i) => (i + 1 >= length ? -1 : i));
    setPlaying(true);
  }, [length]);
  const pause = useCallback(() => setPlaying(false), []);
  const showAll = useCallback(() => {
    setPlaying(false);
    setIndex(length - 1);
  }, [length]);

  return { index, playing, next, prev, play, pause, reset, showAll, setIndex };
}
