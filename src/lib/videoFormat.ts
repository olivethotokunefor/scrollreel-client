export type VideoContainer = 'mp4' | 'webm';

export interface RecordingFormat {
  mimeType: string;
  container: VideoContainer;
  extension: VideoContainer;
  label: 'MP4' | 'WebM';
  isFallback: boolean;
}

const MP4_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=avc1',
  'video/mp4',
] as const;

const WEBM_CANDIDATES = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
] as const;

/**
 * Selects the best MediaRecorder format supported by the current browser,
 * preferring MP4 and falling back to WebM.
 */
export function detectRecordingFormat(): RecordingFormat | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }

  for (const mimeType of MP4_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return {
        mimeType,
        container: 'mp4',
        extension: 'mp4',
        label: 'MP4',
        isFallback: false,
      };
    }
  }

  for (const mimeType of WEBM_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return {
        mimeType,
        container: 'webm',
        extension: 'webm',
        label: 'WebM',
        isFallback: true,
      };
    }
  }

  return null;
}

export function buildExportFilename(
  pageLabel: string,
  width: number,
  height: number,
  extension: VideoContainer,
): string {
  const slug = pageLabel
    .toLowerCase()
    .replace(/\(sample\)/g, '')
    .replace(/^https?:\/\//, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const safeSlug = slug || 'website';
  return `scrollreel-${safeSlug}-${width}x${height}.${extension}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
