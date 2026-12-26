import type { DeviceFrame } from '../types/studio';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameLayout {
  device: DeviceFrame;
  outer: Rect;
  viewport: Rect;
  outerRadius: number;
  viewportRadius: number;
  /** Desktop browser toolbar height (0 for phone). */
  toolbarHeight: number;
  /** Phone outer chassis bezel thickness (0 for desktop). */
  bezelWidth: number;
  scale: number;
}

/**
 * Computes crisp device-frame coordinates sized in exact export canvas pixels
 * (e.g. 1920x1080, 1080x1350, 1080x1920) with balanced breathing room.
 */
export function computeFrameLayout(
  canvasWidth: number,
  canvasHeight: number,
  device: DeviceFrame,
): FrameLayout {
  const minDim = Math.min(canvasWidth, canvasHeight);
  const scale = minDim / 1080;

  if (device === 'phone') {
    const padX = canvasWidth * 0.08;
    const padY = canvasHeight * 0.075;
    const availW = canvasWidth - padX * 2;
    const availH = canvasHeight - padY * 2;

    const targetAspect = 9 / 19;
    let outerH = availH;
    let outerW = outerH * targetAspect;
    if (outerW > availW) {
      outerW = availW;
      outerH = outerW / targetAspect;
    }

    const outerX = (canvasWidth - outerW) / 2;
    const outerY = (canvasHeight - outerH) / 2;
    const bezelWidth = Math.max(10, Math.round(outerW * 0.038));
    const outerRadius = Math.round(outerW * 0.145);
    const viewportRadius = Math.max(8, outerRadius - bezelWidth * 0.85);

    return {
      device,
      outer: { x: outerX, y: outerY, width: outerW, height: outerH },
      viewport: {
        x: outerX + bezelWidth,
        y: outerY + bezelWidth,
        width: outerW - bezelWidth * 2,
        height: outerH - bezelWidth * 2,
      },
      outerRadius,
      viewportRadius,
      toolbarHeight: 0,
      bezelWidth,
      scale,
    };
  }

  // Desktop browser window frame
  const isPortrait = canvasHeight > canvasWidth;
  const padX = canvasWidth * (isPortrait ? 0.065 : 0.08);
  const padY = canvasHeight * (isPortrait ? 0.08 : 0.085);
  const availW = canvasWidth - padX * 2;
  const availH = canvasHeight - padY * 2;

  const targetAspect = isPortrait ? 4 / 3 : 16 / 10;
  let outerW = availW;
  let outerH = outerW / targetAspect;
  if (outerH > availH) {
    outerH = availH;
    outerW = outerH * targetAspect;
  }

  const outerX = (canvasWidth - outerW) / 2;
  const outerY = (canvasHeight - outerH) / 2;
  const toolbarHeight = Math.round(Math.max(40, Math.min(60, outerH * 0.072)));
  const outerRadius = Math.round(Math.max(14, Math.min(26, outerW * 0.016)));

  return {
    device,
    outer: { x: outerX, y: outerY, width: outerW, height: outerH },
    viewport: {
      x: outerX,
      y: outerY + toolbarHeight,
      width: outerW,
      height: outerH - toolbarHeight,
    },
    outerRadius,
    viewportRadius: outerRadius,
    toolbarHeight,
    bezelWidth: 0,
    scale,
  };
}
