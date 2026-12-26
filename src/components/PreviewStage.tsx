import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type RefObject,
} from 'react';
import { renderFrame } from '../canvas/renderFrame';
import { getScrollPhase, type ScrollPhase } from '../canvas/scrollTiming';
import { getOutputPreset, type StudioSettings } from '../types/studio';
import { AlertIcon, FrameIcon, UploadIcon } from './Icons';

export type StageStatus = 'empty' | 'loading' | 'error' | 'ready';

interface PreviewStageProps {
  settings: StudioSettings;
  progress: number;
  pageLabel: string;
  image: HTMLImageElement | null;
  stageStatus: StageStatus;
  loadingMessage?: string | null;
  errorMessage?: string | null;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
  isRecording?: boolean;
  onRequestUpload: () => void;
  onDropFile: (file: File) => void;
  onLoadSample: () => void;
  onClearSource: () => void;
}

const PHASE_LABELS: Record<ScrollPhase, string> = {
  'hold-top': 'HOLD TOP',
  scrolling: 'SCROLLING',
  'hold-bottom': 'HOLD BOTTOM',
};

export function PreviewStage({
  settings,
  progress,
  pageLabel,
  image,
  stageStatus,
  loadingMessage,
  errorMessage,
  canvasRef: externalCanvasRef,
  isRecording = false,
  onRequestUpload,
  onDropFile,
  onLoadSample,
  onClearSource,
}: PreviewStageProps) {
  const internalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = externalCanvasRef ?? internalCanvasRef;
  const [isDragOver, setIsDragOver] = useState(false);

  const preset = getOutputPreset(settings.outputSize);
  const phase = getScrollPhase(progress);

  useEffect(() => {
    if (isRecording || stageStatus !== 'ready') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const draw = () => {
      renderFrame({
        ctx,
        canvasWidth: preset.width,
        canvasHeight: preset.height,
        image,
        progress,
        settings,
        pageLabel,
      });
    };

    draw();

    let active = true;
    document.fonts?.ready.then(() => {
      if (active) draw();
    });

    return () => {
      active = false;
    };
  }, [
    canvasRef,
    image,
    isRecording,
    pageLabel,
    preset.height,
    preset.width,
    progress,
    settings,
    stageStatus,
  ]);

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (isRecording) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragOver(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    if (isRecording) return;
    event.preventDefault();
    setIsDragOver(false);

    const file = event.dataTransfer.files?.[0];
    if (file) {
      onDropFile(file);
    }
  }

  return (
    <section
      aria-label="Video preview screen"
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-4 sm:p-6"
    >
      {/* Monitor spec bar */}
      <div className="flex w-full max-w-4xl items-center justify-between gap-3 font-mono text-xs text-ink-muted">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="truncate">
            {stageStatus === 'ready' ? pageLabel : 'NO SOURCE'}
          </span>
          {stageStatus === 'ready' && !isRecording && (
            <button
              type="button"
              onClick={onClearSource}
              className="shrink-0 rounded px-1.5 py-0.5 text-[0.7rem] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3 tabular-nums">
          {stageStatus === 'ready' && (
            <span className="hidden items-center gap-3 sm:inline-flex">
              <span
                className={
                  phase === 'scrolling' ? 'text-accent' : 'text-ink-muted'
                }
              >
                {PHASE_LABELS[phase]}
              </span>
              <span aria-hidden="true" className="text-border-strong">
                ·
              </span>
            </span>
          )}
          <span>
            {preset.label} · {preset.shortLabel}
          </span>
        </div>
      </div>

      {/* Aspect-locked monitor screen + drag/drop surface */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative flex min-h-72 w-full max-w-4xl flex-1 items-center justify-center [container-type:size] lg:min-h-0"
      >
        <div
          className={`relative overflow-clip rounded-frame border shadow-2xl transition-colors ${
            isDragOver ? 'border-accent' : 'border-border'
          }`}
          style={{
            aspectRatio: preset.aspectRatio,
            width: `min(100cqw, calc(100cqh * ${preset.width / preset.height}))`,
            backgroundColor:
              stageStatus === 'ready'
                ? settings.backgroundColor
                : 'var(--color-surface)',
          }}
        >
          {/* Live export canvas */}
          <canvas
            ref={canvasRef}
            width={preset.width}
            height={preset.height}
            role="img"
            aria-label={`Scrollreel preview of ${pageLabel} in a ${settings.device} frame at ${preset.label}`}
            className={`block size-full ${
              stageStatus === 'ready' ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Empty state overlay */}
          {stageStatus === 'empty' && !isDragOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="flex size-12 items-center justify-center rounded-full border border-border-strong bg-surface-raised text-ink-muted">
                <FrameIcon className="size-6" />
              </div>
              <div className="max-w-xs space-y-1">
                <p className="text-sm font-medium text-ink">
                  No screenshot loaded
                </p>
                <p className="text-xs text-ink-muted">
                  Paste a website link above, drop a PNG/JPG/WebP screenshot
                  here, or try the sample page.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onRequestUpload}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-control bg-accent px-4 py-1.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  <UploadIcon className="size-4" />
                  <span>Upload screenshot</span>
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="min-h-9 rounded-control border border-border-strong bg-surface-raised px-4 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface-hover"
                >
                  Load sample
                </button>
              </div>
            </div>
          )}

          {/* Loading state overlay */}
          {stageStatus === 'loading' && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/95 p-6 text-center"
            >
              <span
                aria-hidden="true"
                className="size-7 animate-spin rounded-full border-2 border-border-strong border-t-accent"
              />
              <p className="font-mono text-xs text-ink">
                {loadingMessage ?? 'Loading screenshot…'}
              </p>
            </div>
          )}

          {/* Error state overlay */}
          {stageStatus === 'error' && !isDragOver && (
            <div
              role="alert"
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-surface/95 p-6 text-center"
            >
              <div className="flex size-12 items-center justify-center rounded-full border border-accent/40 bg-accent-soft text-accent">
                <AlertIcon className="size-5" />
              </div>
              <div className="max-w-sm space-y-1">
                <p className="text-sm font-medium text-ink">
                  Could not load screenshot
                </p>
                <p className="text-xs text-ink-muted">
                  {errorMessage ??
                    'Try uploading a PNG, JPG, or WebP file, or load the sample page.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onRequestUpload}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-control bg-accent px-4 py-1.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  <UploadIcon className="size-4" />
                  <span>Upload screenshot</span>
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="min-h-9 rounded-control border border-border-strong bg-surface-raised px-4 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface-hover"
                >
                  Use sample
                </button>
              </div>
            </div>
          )}

          {/* Drag-and-drop indicator */}
          {isDragOver && (
            <div className="pointer-events-none absolute inset-3 flex flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed border-accent bg-canvas/85 text-center">
              <UploadIcon className="size-6 text-accent" />
              <p className="text-sm font-medium text-ink">
                Drop screenshot to load
              </p>
              <p className="font-mono text-xs text-ink-muted">
                PNG, JPG, or WebP · up to 20 MB
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
