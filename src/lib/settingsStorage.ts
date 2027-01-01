import {
  DEFAULT_SETTINGS,
  OUTPUT_PRESETS,
  type DeviceFrame,
  type OutputSizeId,
  type StudioSettings,
} from '../types/studio';
import {
  MAX_DURATION_SEC,
  MIN_DURATION_SEC,
} from './captureDuration';
import { normalizeHexColor } from './color';

export { MAX_DURATION_SEC, MIN_DURATION_SEC };

const STORAGE_KEY = 'scrollreel:studio-settings:v1';

function isDeviceFrame(value: unknown): value is DeviceFrame {
  return value === 'desktop' || value === 'phone';
}

function isOutputSizeId(value: unknown): value is OutputSizeId {
  return OUTPUT_PRESETS.some((preset) => preset.id === value);
}

function clampDuration(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SETTINGS.durationSec;
  }
  return Math.min(MAX_DURATION_SEC, Math.max(MIN_DURATION_SEC, Math.round(value)));
}

/**
 * Loads persisted studio settings from localStorage with strict validation.
 */
export function loadSettings(): StudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_SETTINGS;
    }

    const record = parsed as Record<string, unknown>;
    const normalizedColor =
      typeof record.backgroundColor === 'string'
        ? normalizeHexColor(record.backgroundColor)
        : null;

    return {
      device: isDeviceFrame(record.device)
        ? record.device
        : DEFAULT_SETTINGS.device,
      outputSize: isOutputSizeId(record.outputSize)
        ? record.outputSize
        : DEFAULT_SETTINGS.outputSize,
      durationSec: clampDuration(record.durationSec),
      backgroundColor: normalizedColor ?? DEFAULT_SETTINGS.backgroundColor,
      hidePopups:
        typeof record.hidePopups === 'boolean'
          ? record.hidePopups
          : DEFAULT_SETTINGS.hidePopups,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Saves studio settings to localStorage, ignoring storage quota/privacy errors.
 */
export function saveSettings(settings: StudioSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore errors in restricted or private browsing contexts.
  }
}

export function areSettingsDefault(settings: StudioSettings): boolean {
  return (
    settings.device === DEFAULT_SETTINGS.device &&
    settings.outputSize === DEFAULT_SETTINGS.outputSize &&
    settings.durationSec === DEFAULT_SETTINGS.durationSec &&
    settings.backgroundColor.toLowerCase() ===
      DEFAULT_SETTINGS.backgroundColor.toLowerCase() &&
    settings.hidePopups === DEFAULT_SETTINGS.hidePopups
  );
}
