import type { DeviceFrame } from '../types/studio';

const DEFAULT_DEV_API_URL = 'http://localhost:3001';
const SLOW_SERVER_DELAY_MS = 4_500;
const CLIENT_TIMEOUT_MS = 90_000;

export class CaptureApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'CaptureApiError';
    this.status = status;
  }
}

export interface CaptureApiResult {
  blob: Blob;
  width: number;
  height: number;
  truncated: boolean;
  displayLabel: string;
  normalizedUrl: string;
}

export interface CaptureApiOptions {
  url: string;
  device: DeviceFrame;
  signal?: AbortSignal;
  onSlow?: () => void;
}

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  return DEFAULT_DEV_API_URL;
}

/**
 * Normalizes a user-entered website link (prepends https:// if missing)
 * and rejects non-http/https schemes.
 */
export function normalizeInputUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function extractDisplayLabel(normalizedUrl: string): string {
  try {
    const parsed = new URL(normalizedUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/$/, '');
    return `${host}${path}`.slice(0, 60);
  } catch {
    return normalizedUrl;
  }
}

function combineSignals(
  externalSignal: AbortSignal | undefined,
  timeoutSignal: AbortSignal,
): AbortSignal {
  if (!externalSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([externalSignal, timeoutSignal]);
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  externalSignal.addEventListener('abort', abort, { once: true });
  timeoutSignal.addEventListener('abort', abort, { once: true });
  return controller.signal;
}

/**
 * Calls POST /api/capture and returns the screenshot as a Blob so local
 * object URLs keep the <canvas> untainted for MediaRecorder export.
 */
export async function captureWebsiteScreenshot({
  url,
  device,
  signal,
  onSlow,
}: CaptureApiOptions): Promise<CaptureApiResult> {
  const normalizedUrl = normalizeInputUrl(url);
  if (!normalizedUrl) {
    throw new CaptureApiError(
      'Enter a valid website link (starting with http:// or https://).',
      400,
    );
  }

  const endpoint = `${getApiBaseUrl()}/api/capture`;
  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => {
    timeoutController.abort();
  }, CLIENT_TIMEOUT_MS);

  const slowTimerId = onSlow
    ? window.setTimeout(() => onSlow(), SLOW_SERVER_DELAY_MS)
    : undefined;

  const requestSignal = combineSignals(signal, timeoutController.signal);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: normalizedUrl, device }),
      signal: requestSignal,
    });

    if (!response.ok) {
      let message = 'Could not capture that website. Please try again.';
      try {
        const data = (await response.json()) as { error?: unknown };
        if (typeof data.error === 'string' && data.error.trim()) {
          message = data.error;
        }
      } catch {
        // Response wasn't JSON — keep default error message.
      }
      throw new CaptureApiError(message, response.status);
    }

    const blob = await response.blob();
    if (!blob.type.startsWith('image/') || blob.size === 0) {
      throw new CaptureApiError(
        'Server returned an unexpected response instead of an image.',
        response.status,
      );
    }

    const width = Number.parseInt(
      response.headers.get('X-Capture-Width') ?? '0',
      10,
    );
    const height = Number.parseInt(
      response.headers.get('X-Capture-Height') ?? '0',
      10,
    );
    const truncated = response.headers.get('X-Capture-Truncated') === 'true';

    return {
      blob,
      width: Number.isFinite(width) ? width : 0,
      height: Number.isFinite(height) ? height : 0,
      truncated,
      displayLabel: extractDisplayLabel(normalizedUrl),
      normalizedUrl,
    };
  } catch (err) {
    if (err instanceof CaptureApiError) {
      throw err;
    }

    if (timeoutController.signal.aborted) {
      throw new CaptureApiError(
        'The capture server timed out. Please try again in a moment.',
        504,
      );
    }

    if (signal?.aborted) {
      throw err;
    }

    throw new CaptureApiError(
      'Could not reach the capture server. Check that it is running and try again.',
      0,
    );
  } finally {
    window.clearTimeout(timeoutId);
    if (slowTimerId !== undefined) {
      window.clearTimeout(slowTimerId);
    }
  }
}
