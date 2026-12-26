/**
 * Fraction of the total video duration spent paused at the top and bottom
 * of the page before and after scrolling.
 */
export const TOP_HOLD_RATIO = 0.1;
export const BOTTOM_HOLD_RATIO = 0.1;

export type ScrollPhase = 'hold-top' | 'scrolling' | 'hold-bottom';

/** Clamp any finite number to the inclusive [0, 1] interval. */
export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Smooth cubic ease-in-out curve for calm, cinematic scroll motion.
 */
export function easeInOutCubic(t: number): number {
  const x = clampUnit(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Returns which phase the playhead is currently in for UI feedback.
 */
export function getScrollPhase(progress: number): ScrollPhase {
  const p = clampUnit(progress);
  if (p <= TOP_HOLD_RATIO) return 'hold-top';
  if (p >= 1 - BOTTOM_HOLD_RATIO) return 'hold-bottom';
  return 'scrolling';
}

/**
 * Maps normalized timeline progress [0, 1] to eased vertical scroll
 * position [0, 1], pausing at the top and bottom of the page.
 */
export function computeScrollFraction(progress: number): number {
  const p = clampUnit(progress);

  if (p <= TOP_HOLD_RATIO) return 0;
  if (p >= 1 - BOTTOM_HOLD_RATIO) return 1;

  const activeSpan = 1 - TOP_HOLD_RATIO - BOTTOM_HOLD_RATIO;
  const localT = (p - TOP_HOLD_RATIO) / activeSpan;
  return easeInOutCubic(localT);
}
