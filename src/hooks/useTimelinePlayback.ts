import { useCallback, useEffect, useRef, useState } from 'react';
import { clampUnit } from '../canvas/scrollTiming';

export interface TimelinePlayback {
  progress: number;
  isPlaying: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  scrubTo: (nextProgress: number) => void;
  jumpToStart: () => void;
  jumpToEnd: () => void;
  nudgeBySeconds: (deltaSeconds: number) => void;
}

const MAX_FRAME_DELTA_MS = 100;

/**
 * Manages requestAnimationFrame playback and scrubbing for the studio timeline.
 */
export function useTimelinePlayback(durationSec: number): TimelinePlayback {
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const progressRef = useRef(0);
  const durationRef = useRef(durationSec);
  const rafIdRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    durationRef.current = Math.max(0.5, durationSec);
  }, [durationSec]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastTimestampRef.current = null;
  }, []);

  const commitProgress = useCallback((next: number) => {
    const clamped = clampUnit(next);
    progressRef.current = clamped;
    setProgress(clamped);
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      stopLoop();
      return;
    }

    const tick = (now: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = now;
        rafIdRef.current = requestAnimationFrame(tick);
        return;
      }

      const rawDeltaMs = now - lastTimestampRef.current;
      lastTimestampRef.current = now;
      const clampedDeltaSec = Math.min(rawDeltaMs, MAX_FRAME_DELTA_MS) / 1000;

      const next = progressRef.current + clampedDeltaSec / durationRef.current;
      if (next >= 1) {
        commitProgress(1);
        setIsPlaying(false);
        return;
      }

      commitProgress(next);
      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);

    return stopLoop;
  }, [commitProgress, isPlaying, stopLoop]);

  const play = useCallback(() => {
    if (progressRef.current >= 1) {
      commitProgress(0);
    }
    setIsPlaying(true);
  }, [commitProgress]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (prev) return false;
      if (progressRef.current >= 1) {
        commitProgress(0);
      }
      return true;
    });
  }, [commitProgress]);

  const scrubTo = useCallback(
    (nextProgress: number) => {
      setIsPlaying(false);
      commitProgress(nextProgress);
    },
    [commitProgress],
  );

  const jumpToStart = useCallback(() => {
    setIsPlaying(false);
    commitProgress(0);
  }, [commitProgress]);

  const jumpToEnd = useCallback(() => {
    setIsPlaying(false);
    commitProgress(1);
  }, [commitProgress]);

  const nudgeBySeconds = useCallback(
    (deltaSeconds: number) => {
      setIsPlaying(false);
      const deltaProgress = deltaSeconds / durationRef.current;
      commitProgress(progressRef.current + deltaProgress);
    },
    [commitProgress],
  );

  return {
    progress,
    isPlaying,
    play,
    pause,
    togglePlay,
    scrubTo,
    jumpToStart,
    jumpToEnd,
    nudgeBySeconds,
  };
}
