import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Drives playback of a fixed number of frames with requestAnimationFrame.
 * Speed is in steps per second, so a 30 000-step bubble sort and a 600-step
 * merge sort can both be watched at a sensible pace, and the frame rate never
 * exceeds the display's refresh rate.
 */
export function usePlayer(totalFrames: number, { autoPlay = false, onFinish }: { autoPlay?: boolean; onFinish?: () => void } = {}) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState(60); // steps per second

  const frameRef = useRef(0);
  const speedRef = useRef(speed);
  const finishRef = useRef(onFinish);
  const [prevTotal, setPrevTotal] = useState(totalFrames);

  // A new recording starts from frame 0 (state adjusted during render, no effect).
  if (prevTotal !== totalFrames) {
    setPrevTotal(totalFrames);
    setFrame(0);
  }

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  useEffect(() => {
    finishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const seek = useCallback(
    (f: number) => {
      const clamped = Math.max(0, Math.min(totalFrames - 1, Math.round(f)));
      frameRef.current = clamped;
      setFrame(clamped);
      return clamped;
    },
    [totalFrames],
  );

  useEffect(() => {
    if (!playing) return;
    if (frameRef.current >= totalFrames - 1) frameRef.current = 0; // replay from start
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const tick = (now: number) => {
      carry += ((now - last) / 1000) * speedRef.current;
      last = now;
      const advance = Math.floor(carry);
      if (advance > 0) {
        carry -= advance;
        const next = Math.min(totalFrames - 1, frameRef.current + advance);
        frameRef.current = next;
        setFrame(next);
        if (next >= totalFrames - 1) {
          setPlaying(false);
          finishRef.current?.();
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, totalFrames]);

  const step = useCallback(
    (delta: number) => {
      setPlaying(false);
      const f = seek(frameRef.current + delta);
      if (f >= totalFrames - 1 && delta > 0) finishRef.current?.();
    },
    [seek, totalFrames],
  );

  return { frame, playing, setPlaying, speed, setSpeed, seek, step };
}
