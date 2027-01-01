import { BOTTOM_HOLD_RATIO, TOP_HOLD_RATIO } from '../canvas/scrollTiming';
import type { DeviceFrame } from '../types/studio';

export const MIN_DURATION_SEC = 4;
export const MAX_DURATION_SEC = 60;
export const TARGET_SCROLL_PX_PER_SEC = 400;

const CSS_VIEWPORT: Record<DeviceFrame, { width: number; height: number }> = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 823 },
};

/**
 * Estimates a readable video duration targeting ~400 CSS px/sec of active
 * scrolling (excluding the top and bottom hold pauses).
 */
export function computeRecommendedDurationSec(
  imageWidth: number,
  imageHeight: number,
  device: DeviceFrame,
): number {
  if (imageWidth <= 0 || imageHeight <= 0) return 10;

  const viewport = CSS_VIEWPORT[device];
  const cssHeight = (imageHeight / imageWidth) * viewport.width;
  const scrollDistance = Math.max(0, cssHeight - viewport.height);
  const activeSpan = 1 - TOP_HOLD_RATIO - BOTTOM_HOLD_RATIO;

  const scrollSec = scrollDistance / TARGET_SCROLL_PX_PER_SEC;
  const totalSec = Math.round(scrollSec / activeSpan);

  return Math.min(MAX_DURATION_SEC, Math.max(MIN_DURATION_SEC, totalSec));
}
