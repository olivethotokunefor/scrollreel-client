import { useId, type ChangeEvent, type FormEvent, type RefObject } from 'react';
import { formatTimecode } from '../lib/formatTime';
import { ACCEPTED_IMAGE_ATTR } from '../lib/screenshotFile';
import { ArrowRightIcon, GlobeIcon, UploadIcon } from './Icons';

interface StudioHeaderProps {
  url: string;
  onUrlChange: (value: string) => void;
  onCaptureSubmit: () => void;
  isCapturing: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File | undefined) => void;
  isRecording: boolean;
  canRecord: boolean;
  recordingSeconds: number;
  onRecordClick: () => void;
}

export function StudioHeader({
  url,
  onUrlChange,
  onCaptureSubmit,
  isCapturing,
  fileInputRef,
  onFileSelected,
  isRecording,
  canRecord,
  recordingSeconds,
  onRecordClick,
}: StudioHeaderProps) {
  const urlInputId = useId();
  const controlsBusy = isRecording || isCapturing;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCaptureSubmit();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    onFileSelected(file);
    // Reset input value so re-selecting the same filename still fires onChange.
    event.target.value = '';
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-border bg-surface px-4 py-3 sm:px-5">
      {/* Brand mark */}
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-block size-2.5 rounded-full bg-accent"
        />
        <h1 className="font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Scrollreel
        </h1>
      </div>

      {/* URL capture + local screenshot upload */}
      <div className="order-3 flex w-full min-w-0 items-center gap-2 md:order-2 md:max-w-2xl md:flex-1">
        <form
          onSubmit={handleSubmit}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <label htmlFor={urlInputId} className="visually-hidden">
            Website URL to capture
          </label>
          <div className="relative flex min-w-0 flex-1 items-center">
            <GlobeIcon className="pointer-events-none absolute inset-s-3 size-4 text-ink-muted" />
            <input
              id={urlInputId}
              name="url"
              type="text"
              inputMode="url"
              autoComplete="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="https://example.com"
              value={url}
              disabled={controlsBusy}
              onChange={(event) => onUrlChange(event.target.value)}
              className="min-h-10 w-full min-w-0 rounded-control border border-border-strong bg-canvas py-2 ps-9 pe-3 font-sans text-base text-ink placeholder:text-ink-muted disabled:opacity-50 md:text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={controlsBusy}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-control border border-border-strong bg-surface-raised px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:not-disabled:bg-surface-hover active:bg-border disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{isCapturing ? 'Capturing…' : 'Capture'}</span>
            {!isCapturing && <ArrowRightIcon className="size-4" />}
          </button>
        </form>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_ATTR}
          onChange={handleFileChange}
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          disabled={isRecording}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Upload screenshot image"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-control border border-border-strong bg-canvas px-3 py-2 text-sm font-medium text-ink transition-colors hover:not-disabled:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <UploadIcon className="size-4" />
          <span className="hidden sm:inline">Upload</span>
        </button>
      </div>

      {/* Hardware-style Record button */}
      <div className="order-2 flex items-center md:order-3">
        <button
          type="button"
          disabled={!isRecording && !canRecord}
          onClick={onRecordClick}
          aria-pressed={isRecording}
          aria-label={isRecording ? 'Stop recording' : 'Record scroll video'}
          className={`inline-flex min-h-10 items-center gap-2.5 rounded-full border px-3.5 py-1.5 font-sans text-sm font-semibold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
            isRecording
              ? 'border-accent bg-accent text-accent-ink hover:not-disabled:bg-accent-hover'
              : 'border-border-strong bg-surface-raised text-ink hover:not-disabled:bg-surface-hover'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block shrink-0 transition-all ${
              isRecording
                ? 'size-2.5 rounded-xs bg-accent-ink'
                : 'size-3 rounded-full bg-accent ring-2 ring-accent-soft'
            }`}
          />
          <span>{isRecording ? 'STOP' : 'REC'}</span>
          {isRecording && (
            <>
              <span
                aria-hidden="true"
                className="h-3.5 w-px bg-current opacity-40"
              />
              <span className="font-mono text-xs font-medium tabular-nums">
                {formatTimecode(recordingSeconds)}
              </span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
