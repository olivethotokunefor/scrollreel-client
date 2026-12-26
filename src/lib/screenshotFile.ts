export const MAX_SCREENSHOT_BYTES = 20 * 1024 * 1024; // 20 MB

const ACCEPTED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const ACCEPTED_IMAGE_ATTR = 'image/png,image/jpeg,image/webp';

export type FileValidationResult =
  | { ok: true; file: File }
  | { ok: false; error: string };

/**
 * Validates a user-selected screenshot before creating an object URL.
 */
export function validateScreenshotFile(file: File | undefined): FileValidationResult {
  if (!file) {
    return { ok: false, error: 'No image file was selected.' };
  }

  if (!ACCEPTED_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Unsupported file type. Please upload a PNG, JPG, or WebP screenshot.',
    };
  }

  if (file.size === 0) {
    return { ok: false, error: 'That image file appears to be empty.' };
  }

  if (file.size > MAX_SCREENSHOT_BYTES) {
    return {
      ok: false,
      error: 'Image is larger than 20 MB. Please upload a smaller screenshot.',
    };
  }

  return { ok: true, file };
}
