import type { StudioSettings } from '../types/studio';
import { traceRoundedRect, truncateTextToWidth } from './drawHelpers';
import { computeFrameLayout, type FrameLayout } from './frameLayout';
import { computeScrollFraction } from './scrollTiming';

export interface RenderFrameOptions {
  ctx: CanvasRenderingContext2D;
  canvasWidth: number;
  canvasHeight: number;
  image: HTMLImageElement | null;
  progress: number;
  settings: StudioSettings;
  pageLabel: string;
}

const CHROME_BG = '#222227';
const CHROME_DIVIDER = 'rgba(255, 255, 255, 0.08)';
const CHROME_HIGHLIGHT = 'rgba(255, 255, 255, 0.14)';
const ADDRESS_BG = 'rgba(0, 0, 0, 0.28)';
const ADDRESS_TEXT = '#b8b5ae';
const PHONE_BODY = '#111114';
const PHONE_RIM = 'rgba(255, 255, 255, 0.16)';

const TRAFFIC_LIGHTS = ['#ff5f57', '#febc2e', '#28c840'] as const;

function drawDeviceShadow(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
): void {
  const { outer, outerRadius, scale } = layout;

  // Wide ambient shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = Math.round(70 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(30 * scale);
  ctx.fillStyle = '#0d0d0f';
  traceRoundedRect(ctx, outer.x, outer.y, outer.width, outer.height, outerRadius);
  ctx.fill();
  ctx.restore();

  // Tight grounding contact shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = Math.round(20 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(8 * scale);
  ctx.fillStyle = '#0d0d0f';
  traceRoundedRect(ctx, outer.x, outer.y, outer.width, outer.height, outerRadius);
  ctx.fill();
  ctx.restore();
}

function drawDesktopChrome(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  pageLabel: string,
): void {
  const { outer, outerRadius, toolbarHeight } = layout;

  // Window body fill
  ctx.save();
  traceRoundedRect(ctx, outer.x, outer.y, outer.width, outer.height, outerRadius);
  ctx.fillStyle = CHROME_BG;
  ctx.fill();
  ctx.restore();

  // Top bar divider line
  ctx.save();
  ctx.strokeStyle = CHROME_DIVIDER;
  ctx.lineWidth = Math.max(1, toolbarHeight * 0.025);
  ctx.beginPath();
  ctx.moveTo(outer.x, outer.y + toolbarHeight);
  ctx.lineTo(outer.x + outer.width, outer.y + toolbarHeight);
  ctx.stroke();
  ctx.restore();

  // Window traffic light buttons
  const dotRadius = Math.max(4, toolbarHeight * 0.125);
  const dotGap = dotRadius * 3.1;
  const dotStartX = outer.x + toolbarHeight * 0.52;
  const dotY = outer.y + toolbarHeight / 2;

  TRAFFIC_LIGHTS.forEach((color, index) => {
    ctx.beginPath();
    ctx.arc(dotStartX + index * dotGap, dotY, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  // Recessed address bar
  const barHeight = toolbarHeight * 0.58;
  const barY = outer.y + (toolbarHeight - barHeight) / 2;
  const dotsRightEdge = dotStartX + (TRAFFIC_LIGHTS.length - 1) * dotGap + dotRadius;
  const maxBarWidth = Math.min(outer.width * 0.54, outer.width - (dotsRightEdge - outer.x) * 2 - 24);

  if (maxBarWidth > 90) {
    const barX = outer.x + (outer.width - maxBarWidth) / 2;
    ctx.save();
    traceRoundedRect(ctx, barX, barY, maxBarWidth, barHeight, barHeight * 0.28);
    ctx.fillStyle = ADDRESS_BG;
    ctx.fill();

    const fontSize = Math.max(11, Math.round(toolbarHeight * 0.27));
    ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
    ctx.fillStyle = ADDRESS_TEXT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const label = truncateTextToWidth(ctx, pageLabel, maxBarWidth - 28);
    ctx.fillText(label, barX + maxBarWidth / 2, dotY + 0.5);
    ctx.restore();
  }
}

function drawPhoneBody(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
): void {
  const { outer, outerRadius } = layout;

  ctx.save();
  traceRoundedRect(ctx, outer.x, outer.y, outer.width, outer.height, outerRadius);
  ctx.fillStyle = PHONE_BODY;
  ctx.fill();
  ctx.restore();
}

function drawPhoneOverlays(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
): void {
  const { outer, viewport, outerRadius } = layout;

  // Dynamic-island pill inside top of screen
  const pillW = viewport.width * 0.3;
  const pillH = Math.max(12, Math.round(viewport.width * 0.072));
  const pillX = viewport.x + (viewport.width - pillW) / 2;
  const pillY = viewport.y + Math.max(8, Math.round(viewport.width * 0.03));

  ctx.save();
  traceRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.restore();

  // Subtle camera lens dot inside pill
  const lensR = pillH * 0.2;
  ctx.beginPath();
  ctx.arc(pillX + pillW - pillH * 0.55, pillY + pillH / 2, lensR, 0, Math.PI * 2);
  ctx.fillStyle = '#1c2233';
  ctx.fill();

  // Home indicator bar near bottom edge
  const barW = viewport.width * 0.34;
  const barH = Math.max(3, Math.round(viewport.width * 0.012));
  const barX = viewport.x + (viewport.width - barW) / 2;
  const barY = viewport.y + viewport.height - barH - Math.max(6, Math.round(viewport.width * 0.02));

  ctx.save();
  traceRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = 'rgba(20, 20, 24, 0.35)';
  ctx.fill();
  ctx.restore();

  // Outer metallic rim highlight
  ctx.save();
  traceRoundedRect(ctx, outer.x, outer.y, outer.width, outer.height, outerRadius);
  ctx.strokeStyle = PHONE_RIM;
  ctx.lineWidth = Math.max(1.5, outer.width * 0.004);
  ctx.stroke();
  ctx.restore();
}

function drawScreenshot(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  image: HTMLImageElement | null,
  scrollFraction: number,
): void {
  const { viewport, viewportRadius, device } = layout;

  ctx.save();
  if (device === 'desktop') {
    traceRoundedRect(ctx, viewport.x, viewport.y, viewport.width, viewport.height, {
      tl: 0,
      tr: 0,
      br: viewportRadius,
      bl: viewportRadius,
    });
  } else {
    traceRoundedRect(
      ctx,
      viewport.x,
      viewport.y,
      viewport.width,
      viewport.height,
      viewportRadius,
    );
  }
  ctx.clip();

  // White backing in case the screenshot contains transparent regions
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(viewport.x, viewport.y, viewport.width, viewport.height);

  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const imgW = image.naturalWidth;
    const imgH = image.naturalHeight;

    // Fit screenshot cleanly to full viewport width, scrolling vertically
    const visibleSourceHeight = (viewport.height / viewport.width) * imgW;

    if (visibleSourceHeight >= imgH) {
      // Screenshot is shorter than the viewport — draw it aligned at the top
      const drawnHeight = (imgH / imgW) * viewport.width;
      ctx.drawImage(image, 0, 0, imgW, imgH, viewport.x, viewport.y, viewport.width, drawnHeight);
    } else {
      const maxSourceY = imgH - visibleSourceHeight;
      const sourceY = maxSourceY * scrollFraction;

      ctx.drawImage(
        image,
        0,
        sourceY,
        imgW,
        visibleSourceHeight,
        viewport.x,
        viewport.y,
        viewport.width,
        viewport.height,
      );
    }
  } else {
    // Subtle dark placeholder while the screenshot decodes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(viewport.x, viewport.y, viewport.width, viewport.height);
  }

  ctx.restore();
}

function drawDesktopBorder(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
): void {
  const { outer, outerRadius, scale } = layout;

  ctx.save();
  traceRoundedRect(ctx, outer.x, outer.y, outer.width, outer.height, outerRadius);
  ctx.strokeStyle = CHROME_HIGHLIGHT;
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws one complete output frame (background, device frame, scrolled page)
 * at the canvas's true pixel resolution.
 */
export function renderFrame({
  ctx,
  canvasWidth,
  canvasHeight,
  image,
  progress,
  settings,
  pageLabel,
}: RenderFrameOptions): void {
  const scrollFraction = computeScrollFraction(progress);
  const layout = computeFrameLayout(canvasWidth, canvasHeight, settings.device);

  // Fill solid studio background
  ctx.save();
  ctx.fillStyle = settings.backgroundColor;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.restore();

  // Soft depth shadows
  drawDeviceShadow(ctx, layout);

  if (layout.device === 'desktop') {
    drawDesktopChrome(ctx, layout, pageLabel);
    drawScreenshot(ctx, layout, image, scrollFraction);
    drawDesktopBorder(ctx, layout);
  } else {
    drawPhoneBody(ctx, layout);
    drawScreenshot(ctx, layout, image, scrollFraction);
    drawPhoneOverlays(ctx, layout);
  }
}
