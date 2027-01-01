export type DeviceFrame = 'desktop' | 'phone';

export type OutputSizeId = '1920x1080' | '1080x1350' | '1080x1920';

export interface OutputPreset {
  id: OutputSizeId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  aspectRatio: string;
  hint: string;
}

export interface BackgroundSwatch {
  id: string;
  label: string;
  hex: string;
}

export interface StudioSettings {
  device: DeviceFrame;
  outputSize: OutputSizeId;
  durationSec: number;
  backgroundColor: string;
  hidePopups: boolean;
}

export const OUTPUT_PRESETS: readonly OutputPreset[] = [
  {
    id: '1920x1080',
    label: '1920 × 1080',
    shortLabel: '16:9',
    width: 1920,
    height: 1080,
    aspectRatio: '16 / 9',
    hint: 'Wide',
  },
  {
    id: '1080x1350',
    label: '1080 × 1350',
    shortLabel: '4:5',
    width: 1080,
    height: 1350,
    aspectRatio: '4 / 5',
    hint: 'LinkedIn',
  },
  {
    id: '1080x1920',
    label: '1080 × 1920',
    shortLabel: '9:16',
    width: 1080,
    height: 1920,
    aspectRatio: '9 / 16',
    hint: 'Reel',
  },
];

export const BACKGROUND_SWATCHES: readonly BackgroundSwatch[] = [
  { id: 'obsidian', label: 'Obsidian', hex: '#141417' },
  { id: 'studio-slate', label: 'Slate', hex: '#262932' },
  { id: 'warm-stone', label: 'Stone', hex: '#e8e2d9' },
  { id: 'terracotta', label: 'Clay', hex: '#c85b46' },
  { id: 'sage', label: 'Sage', hex: '#4f6256' },
  { id: 'cobalt', label: 'Cobalt', hex: '#2f4568' },
];

export const DEFAULT_SETTINGS: StudioSettings = {
  device: 'desktop',
  outputSize: '1920x1080',
  durationSec: 10,
  backgroundColor: '#262932',
  hidePopups: true,
};

export function getOutputPreset(id: OutputSizeId): OutputPreset {
  return OUTPUT_PRESETS.find((preset) => preset.id === id) ?? OUTPUT_PRESETS[0];
}
