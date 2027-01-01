import { useEffect, useId, useState } from 'react';
import { BOTTOM_HOLD_RATIO, TOP_HOLD_RATIO } from '../canvas/scrollTiming';
import { normalizeHexColor } from '../lib/color';
import {
  areSettingsDefault,
  MAX_DURATION_SEC,
  MIN_DURATION_SEC,
} from '../lib/settingsStorage';
import {
  BACKGROUND_SWATCHES,
  OUTPUT_PRESETS,
  type DeviceFrame,
  type OutputSizeId,
  type StudioSettings,
} from '../types/studio';
import { type RecordingFormat } from '../lib/videoFormat';
import { DesktopIcon, PhoneIcon } from './Icons';

interface SettingsPanelProps {
  settings: StudioSettings;
  recordingFormat: RecordingFormat | null;
  disabled?: boolean;
  onChange: (patch: Partial<StudioSettings>) => void;
  onReset: () => void;
}

const FRAME_OPTIONS: readonly {
  value: DeviceFrame;
  label: string;
}[] = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'phone', label: 'Phone' },
];

const DURATION_PRESETS = [6, 10, 15, 30] as const;

const ASPECT_THUMB_CLASS: Record<OutputSizeId, string> = {
  '1920x1080': 'h-3.5 w-6',
  '1080x1350': 'h-4.5 w-3.5',
  '1080x1920': 'h-5 w-3',
};

export function SettingsPanel({
  settings,
  recordingFormat,
  disabled = false,
  onChange,
  onReset,
}: SettingsPanelProps) {
  const durationId = useId();
  const customColorId = useId();
  const hexInputId = useId();
  const hidePopupsId = useId();

  const [hexDraft, setHexDraft] = useState(settings.backgroundColor);

  useEffect(() => {
    setHexDraft(settings.backgroundColor);
  }, [settings.backgroundColor]);

  const isDefault = areSettingsDefault(settings);
  const topHoldSec = settings.durationSec * TOP_HOLD_RATIO;
  const bottomHoldSec = settings.durationSec * BOTTOM_HOLD_RATIO;
  const scrollSec = Math.max(0, settings.durationSec - topHoldSec - bottomHoldSec);

  function handleHexChange(rawValue: string) {
    setHexDraft(rawValue);
    const normalized = normalizeHexColor(rawValue);
    if (normalized) {
      onChange({ backgroundColor: normalized });
    }
  }

  function handleHexBlur() {
    const normalized = normalizeHexColor(hexDraft);
    if (normalized) {
      setHexDraft(normalized);
      if (normalized !== settings.backgroundColor.toLowerCase()) {
        onChange({ backgroundColor: normalized });
      }
    } else {
      setHexDraft(settings.backgroundColor);
    }
  }

  return (
    <aside
      aria-label="Export settings"
      className="flex flex-col gap-6 border-t border-border bg-surface p-4 sm:p-5 lg:overflow-y-auto lg:border-s lg:border-t-0"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Studio Settings
        </h2>
        <button
          type="button"
          onClick={onReset}
          disabled={disabled || isDefault}
          className="rounded-control px-2 py-1 font-mono text-xs text-ink-muted transition-colors hover:not-disabled:bg-surface-hover hover:not-disabled:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset
        </button>
      </div>

      <fieldset
        disabled={disabled}
        className="flex flex-col gap-6 disabled:opacity-55"
      >
        <legend className="visually-hidden">Video export controls</legend>

      {/* Frame selector */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-medium text-ink">Device frame</legend>
        <div className="grid grid-cols-2 gap-2">
          {FRAME_OPTIONS.map((option) => {
            const isSelected = settings.device === option.value;
            return (
              <label
                key={option.value}
                className={`flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-control border px-3 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-border-strong bg-surface-raised text-ink-muted hover:bg-surface-hover hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="device-frame"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => onChange({ device: option.value })}
                  className="visually-hidden"
                />
                {option.value === 'desktop' ? (
                  <DesktopIcon className="size-4 shrink-0" />
                ) : (
                  <PhoneIcon className="size-4 shrink-0" />
                )}
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Output size selector */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-medium text-ink">Output size</legend>
        <div className="flex flex-col gap-2">
          {OUTPUT_PRESETS.map((preset) => {
            const isSelected = settings.outputSize === preset.id;
            return (
              <label
                key={preset.id}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-2.5 rounded-control border px-3 py-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-border-strong bg-surface-raised text-ink-muted hover:bg-surface-hover hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="output-size"
                  value={preset.id}
                  checked={isSelected}
                  onChange={() =>
                    onChange({ outputSize: preset.id as OutputSizeId })
                  }
                  className="visually-hidden"
                />
                <span className="flex items-center gap-2.5">
                  <span className="flex w-6 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={`inline-block rounded-xs border ${ASPECT_THUMB_CLASS[preset.id]} ${
                        isSelected
                          ? 'border-accent bg-accent-soft'
                          : 'border-ink-muted'
                      }`}
                    />
                  </span>
                  <span className="font-mono text-sm tabular-nums text-ink">
                    {preset.label}
                  </span>
                </span>
                <span className="text-xs text-ink-muted">
                  {preset.shortLabel} · {preset.hint}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Duration slider + quick presets */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={durationId} className="text-sm font-medium text-ink">
            Duration
          </label>
          <span className="font-mono text-sm tabular-nums text-ink">
            {settings.durationSec}s
          </span>
        </div>

        <input
          id={durationId}
          type="range"
          min={MIN_DURATION_SEC}
          max={MAX_DURATION_SEC}
          step={1}
          value={settings.durationSec}
          onChange={(event) =>
            onChange({ durationSec: Number(event.target.value) })
          }
          className="h-6 w-full cursor-pointer accent-accent"
        />

        <div
          aria-hidden="true"
          className="flex justify-between font-mono text-xs text-ink-muted tabular-nums"
        >
          <span>{MIN_DURATION_SEC}s</span>
          <span>{MAX_DURATION_SEC}s</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {DURATION_PRESETS.map((presetSec) => {
            const isActive = settings.durationSec === presetSec;
            return (
              <button
                key={presetSec}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChange({ durationSec: presetSec })}
                className={`min-h-8 rounded-control border font-mono text-xs tabular-nums transition-colors ${
                  isActive
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-border-strong bg-surface-raised text-ink-muted hover:bg-surface-hover hover:text-ink'
                }`}
              >
                {presetSec}s
              </button>
            );
          })}
        </div>

        <p className="font-mono text-[0.7rem] tabular-nums text-ink-muted">
          Hold {topHoldSec.toFixed(1)}s · Scroll {scrollSec.toFixed(1)}s · Hold{' '}
          {bottomHoldSec.toFixed(1)}s
        </p>
      </div>

      {/* Background colour */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-medium text-ink">Background</legend>
        <div className="grid grid-cols-6 gap-2">
          {BACKGROUND_SWATCHES.map((swatch) => {
            const isSelected =
              settings.backgroundColor.toLowerCase() ===
              swatch.hex.toLowerCase();
            return (
              <label
                key={swatch.id}
                title={swatch.label}
                className={`relative block aspect-square cursor-pointer rounded-control border-2 transition-transform has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                  isSelected
                    ? 'scale-105 border-accent'
                    : 'border-border-strong hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                <input
                  type="radio"
                  name="background-color"
                  value={swatch.hex}
                  checked={isSelected}
                  onChange={() => onChange({ backgroundColor: swatch.hex })}
                  className="visually-hidden"
                />
                <span className="visually-hidden">{swatch.label}</span>
              </label>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <label htmlFor={customColorId} className="visually-hidden">
            Pick custom background colour
          </label>
          <input
            id={customColorId}
            type="color"
            value={settings.backgroundColor}
            onChange={(event) =>
              onChange({ backgroundColor: event.target.value })
            }
            className="h-9 w-11 shrink-0 cursor-pointer rounded-control border border-border-strong bg-canvas p-0.5"
          />
          <label htmlFor={hexInputId} className="visually-hidden">
            Background hex colour code
          </label>
          <input
            id={hexInputId}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={7}
            value={hexDraft}
            onChange={(event) => handleHexChange(event.target.value)}
            onBlur={handleHexBlur}
            className="min-h-9 w-full min-w-0 rounded-control border border-border-strong bg-canvas px-2.5 font-mono text-sm uppercase tabular-nums text-ink"
          />
        </div>
      </fieldset>

      {/* Hide cookie banners & chat widgets during capture */}
      <div className="space-y-1">
        <div className="flex items-start gap-2.5">
          <input
            id={hidePopupsId}
            type="checkbox"
            checked={settings.hidePopups}
            onChange={(event) =>
              onChange({ hidePopups: event.target.checked })
            }
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-accent"
          />
          <label
            htmlFor={hidePopupsId}
            className="cursor-pointer text-sm font-medium text-ink"
          >
            Hide popups
          </label>
        </div>
        <p className="ps-6.5 text-xs text-ink-muted">
          Hides cookie banners and chat widgets when capturing a link.
        </p>
      </div>
      </fieldset>

      {/* Detected export format */}
      <div className="mt-auto border-t border-border pt-3 font-mono text-xs text-ink-muted">
        {recordingFormat ? (
          <p>
            Export format:{' '}
            <strong className="font-semibold text-ink">
              {recordingFormat.label}
            </strong>
            {recordingFormat.isFallback && (
              <span className="mt-1 block font-sans text-xs text-ink-muted">
                MP4 recording isn&apos;t supported in this browser, so Scrollreel
                will record WebM.
              </span>
            )}
          </p>
        ) : (
          <p className="text-accent">
            Video recording is not supported in this browser.
          </p>
        )}
      </div>
    </aside>
  );
}
