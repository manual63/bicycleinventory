import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayStep } from "../libs/ridingSkills/scene";

type PlaybackOptions = {
  initial: number;
  /** Advance one animation frame. `dt` is capped at 50ms so a background tab doesn't jump ahead. */
  step: PlayStep;
  /** Value to start from when play begins (e.g. rewind if at the end). */
  playFrom?: (value: number) => number;
};

/**
 * Drives a value with requestAnimationFrame while playing.
 * Any manual `setValue` (slider drag, reset) pauses playback, like a video scrubber.
 */
export function usePlayback({ initial, step, playFrom }: PlaybackOptions) {
  const [value, setRawValue] = useState(initial);
  const [playing, setPlaying] = useState(false);

  // Refs let the rAF loop read the latest value and callbacks without restarting the effect.
  const valueRef = useRef(value);
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let start = 0;
    let last = 0;
    const tick = (ts: number) => {
      if (!start) start = last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const next = stepRef.current({ value: valueRef.current, dt, elapsed: (ts - start) / 1000 });
      valueRef.current = next.value;
      setRawValue(next.value);
      if (next.done) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const setValue = useCallback((v: number) => {
    setPlaying(false);
    valueRef.current = v;
    setRawValue(v);
  }, []);

  const toggle = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (playFrom) {
      valueRef.current = playFrom(valueRef.current);
      setRawValue(valueRef.current);
    }
    setPlaying(true);
  }, [playing, playFrom]);

  return { value, setValue, playing, toggle };
}
