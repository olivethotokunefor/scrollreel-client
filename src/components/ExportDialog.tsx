import { useEffect, useId, useRef } from 'react';
import type { RecordedVideo } from '../hooks/useCanvasRecorder';
import { formatTimecode } from '../lib/formatTime';
import { formatFileSize } from '../lib/videoFormat';

interface ExportDialogProps {
  video: RecordedVideo | null;
  onClose: () => void;
}

export function ExportDialog({ video, onClose }: ExportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (video && !dialog.open) {
      dialog.showModal();
    } else if (!video && dialog.open) {
      dialog.close();
    }
  }, [video]);

  // Fallback light-dismiss for browsers without <dialog closedby="any"> (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  function handleClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="export-dialog m-auto w-[min(92dvw,48rem)] rounded-panel border border-border-strong bg-surface p-0 text-ink shadow-2xl"
    >
      {video && (
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1
                id={titleId}
                className="font-display text-2xl font-extrabold tracking-tight text-ink"
              >
                Export ready
              </h1>
              <p className="font-mono text-xs tabular-nums text-ink-muted">
                {video.format.label} · {video.width}×{video.height} ·{' '}
                {formatTimecode(video.durationSec)} ·{' '}
                {formatFileSize(video.sizeBytes)}
              </p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                value="close"
                className="min-h-9 rounded-control border border-border-strong bg-surface-raised px-3 text-sm font-medium text-ink transition-colors hover:not-disabled:bg-surface-hover"
              >
                Close
              </button>
            </form>
          </div>

          {/* Recorded video preview */}
          <div className="overflow-clip rounded-control border border-border bg-canvas">
            <video
              key={video.blobUrl}
              src={video.blobUrl}
              controls
              playsInline
              loop
              className="block max-h-[60dvh] w-full bg-canvas object-contain"
            />
          </div>

          {/* Format / throttling notices */}
          {(video.format.isFallback || video.hadBackgroundTab) && (
            <div className="space-y-1.5 rounded-control border border-border bg-surface-raised px-3.5 py-2.5 text-xs text-ink-muted">
              {video.format.isFallback && (
                <p>
                  Saved as <strong className="text-ink">WebM</strong> because
                  this browser does not support MP4 recording.
                </p>
              )}
              {video.hadBackgroundTab && (
                <p>
                  This tab moved to the background during recording — check the
                  preview above for skipped frames.
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="truncate font-mono text-xs text-ink-muted">
              {video.filename}
            </p>
            <a
              href={video.blobUrl}
              download={video.filename}
              autoFocus
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-control bg-accent px-5 py-2 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              Download {video.format.label}
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}
