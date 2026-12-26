import { useId, useState } from 'react';
import { BOTTOM_HOLD_RATIO, TOP_HOLD_RATIO } from '../canvas/scrollTiming';
import { formatTimecode } from '../lib/formatTime';
import { PauseIcon, PlayIcon, SkipStartIcon } from './Icons';

const THUMBNAIL_STOPS = [0, 20, 40, 60, 80, 100] as const;

interface TimelineBarProps {
  imageSrc: string | null;
  progress: number;
  durationSec: number;
  isPlaying: boolean;
  disabled?: boolean;
  onProgressChange: (nextProgress: number) => void;
  onTogglePlay: () => void;
  onJumpToStart: () => void;
}

export function TimelineBar({
  imageSrc,
  progress,
  durationSec,
  isPlaying,
  disabled = false,
  onProgressChange,
  onTogglePlay,
  onJumpToStart,
}: TimelineBarProps) {
  const scrubberId = useId();
  const [isScrubbing, setIsScrubbing] = useState(false);

  const clamped = Math.min(1, Math.max(0, progress));
  const currentSec = clamped * durationSec;
  const playheadPercent = clamped * 100;
  const isAtEnd = clamped >= 1 && !isPlaying;

  const playButtonLabel = isPlaying
    ? 'Pause preview'
    : isAtEnd
      ? 'Replay preview'
      : 'Play preview';
  const playButtonText = isPlaying ? 'Pause' : isAtEnd ? 'Replay' : 'Play';

  const rulerTicks = [
    { percent: 0, label: formatTimecode(0) },
    {
      percent: TOP_HOLD_RATIO * 100,
      label: formatTimecode(durationSec * TOP_HOLD_RATIO),
      isHoldBoundary: true,
    },
    { percent: 50, label: formatTimecode(durationSec * 0.5) },
    {
      percent: (1 - BOTTOM_HOLD_RATIO) * 100,
      label: formatTimecode(durationSec * (1 - BOTTOM_HOLD_RATIO)),
      isHoldBoundary: true,
    },
    { percent: 100, label: formatTimecode(durationSec) },
  ];

  return (
    <section
      aria-label="Timeline controls"
      className="border-t border-border bg-surface px-4 pt-3 pb-4 sm:px-5"
    >
      {/* Transport row */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={onJumpToStart}
            aria-label="Jump to start"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-control border border-border-strong bg-surface-raised text-ink transition-colors hover:not-disabled:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SkipStartIcon className="size-4" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onTogglePlay}
            aria-pressed={isPlaying}
            aria-label={playButtonLabel}
            className="inline-flex min-h-9 min-w-22 items-center justify-center gap-1.5 rounded-control border border-border-strong bg-surface-raised px-3.5 text-sm font-medium text-ink transition-colors hover:not-disabled:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPlaying ? (
              <PauseIcon className="size-4" />
            ) : (
              <PlayIcon className="size-4" />
            )}
            <span>{playButtonText}</span>
          </button>

          <p
            aria-live="off"
            className="ms-2 font-mono text-sm tabular-nums text-ink"
          >
            <span>{formatTimecode(currentSec)}</span>
            <span className="mx-1.5 text-ink-muted">/</span>
            <span className="text-ink-muted">
              {formatTimecode(durationSec)}
            </span>
          </p>
        </div>

        <p className="hidden font-mono text-xs text-ink-muted sm:block">
          Space play/pause · ← → scrub · Home start
        </p>
      </div>

      {/* Time ruler ticks */}
      <div
        aria-hidden="true"
        className="relative mb-2.5 h-4 font-mono text-[0.65rem] leading-none tabular-nums text-ink-muted"
      >
        {rulerTicks.map((tick) => {
          const alignClass =
            tick.percent === 0
              ? 'translate-x-0'
              : tick.percent === 100
                ? '-translate-x-full'
                : '-translate-x-1/2';

          return (
            <span
              key={tick.percent}
              className={`absolute top-0 whitespace-nowrap ${alignClass} ${
                tick.isHoldBoundary ? 'hidden text-ink-muted/75 sm:inline' : ''
              }`}
              style={{ left: `${tick.percent}%` }}
            >
              {tick.label}
            </span>
          );
        })}
      </div>

      {/* Filmstrip scrubber track */}
      <div className="relative">
        <label htmlFor={scrubberId} className="visually-hidden">
          Timeline playhead position
        </label>

        <div
          aria-hidden="true"
          className="grid h-16 grid-cols-6 overflow-clip rounded-control border border-border-strong bg-canvas"
        >
          {THUMBNAIL_STOPS.map((positionPercent) => (
            <div
              key={positionPercent}
              className="h-full border-e border-black/40 bg-cover bg-no-repeat last:border-e-0"
              style={
                imageSrc
                  ? {
                      backgroundImage: `url("${imageSrc}")`,
                      backgroundPosition: `center ${positionPercent}%`,
                    }
                  : undefined
              }
            />
          ))}
        </div>

        {/* Hold-zone tinting and subtle boundary lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 inset-s-0 rounded-s-control border-e border-dashed border-white/30 bg-black/35"
          style={{ width: `${TOP_HOLD_RATIO * 100}%` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 inset-e-0 rounded-e-control border-s border-dashed border-white/30 bg-black/35"
          style={{ width: `${BOTTOM_HOLD_RATIO * 100}%` }}
        />

        {/* Visual tomato-red playhead */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[-5px] w-0.5 -translate-x-1/2 bg-accent"
          style={{ left: `${playheadPercent}%` }}
        >
          <span
            className={`absolute inset-x-1/2 -top-1 block h-2.5 w-3.5 -translate-x-1/2 rounded-xs bg-accent shadow-md transition-transform ${
              isScrubbing ? 'scale-125' : ''
            }`}
          />
        </div>

        {/* Native accessible range slider stretched over the strip */}
        <input
          id={scrubberId}
          type="range"
          min={0}
          max={1000}
          step={1}
          disabled={disabled}
          value={Math.round(clamped * 1000)}
          aria-valuetext={`${formatTimecode(currentSec)} of ${formatTimecode(durationSec)}`}
          onPointerDown={() => setIsScrubbing(true)}
          onPointerUp={() => setIsScrubbing(false)}
          onPointerCancel={() => setIsScrubbing(false)}
          onBlur={() => setIsScrubbing(false)}
          onChange={(event) =>
            onProgressChange(Number(event.target.value) / 1000)
          }
          className={`timeline-scrubber absolute inset-0 h-full w-full ${
            disabled ? 'cursor-not-allowed' : 'cursor-ew-resize'
          }`}
        />
      </div>
    </section>
  );
}
