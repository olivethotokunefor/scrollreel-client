const SHORT_HEX_RE = /^#?([0-9a-fA-F]{3})$/;
const FULL_HEX_RE = /^#?([0-9a-fA-F]{6})$/;

/**
 * Normalizes a 3- or 6-digit hex colour string to lowercase "#rrggbb".
 * Returns null if the input is not a valid hex colour.
 */
export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();

  const fullMatch = FULL_HEX_RE.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }

  const shortMatch = SHORT_HEX_RE.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  return null;
}
