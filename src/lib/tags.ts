export const DEFAULT_TAG_COLOR = '#8E5BE8';

/** Curated colors used by the tag editor. Each value is a safe six-digit hex color. */
export const TAG_COLOR_PALETTE = [
  { name: 'Tomato', value: '#E5534B' },
  { name: 'Tangerine', value: '#F08C3A' },
  { name: 'Sun', value: '#D99A16' },
  { name: 'Leaf', value: '#3BA55C' },
  { name: 'Teal', value: '#22A6A0' },
  { name: 'Sky', value: '#2F8FE0' },
  { name: 'Indigo', value: '#5B6CE8' },
  { name: 'Violet', value: '#8E5BE8' },
  { name: 'Berry', value: '#D2559A' },
  { name: 'Slate', value: '#697386' },
] as const;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** Convert a tag to the canonical key used in tasks, filters, and settings. */
export function canonicalTagName(value: string): string {
  return value.trim().replace(/^#+/, '').toLowerCase();
}

/** Accept only CSS-safe six-digit colors; never pass arbitrary settings into style attributes. */
export function safeTagColor(value: unknown): string | undefined {
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) return undefined;
  return value.toUpperCase();
}

export function sanitizeTagColors(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const [tag, color] of Object.entries(value as Record<string, unknown>)) {
    const key = canonicalTagName(tag);
    const safe = safeTagColor(color);
    if (key && safe) result[key] = safe;
  }
  return result;
}

export function getTagColor(tag: string, colors?: Record<string, string>): string | undefined {
  const key = canonicalTagName(tag);
  if (!key || !colors) return undefined;
  return safeTagColor(colors[key]);
}

function rgb(color: string) {
  return [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16));
}

function foregroundFor(color: string): string {
  const [r, g, b] = rgb(color).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#FFFFFF';
}

/** Inline styles for custom chips. Undefined means use the app's default tag styling. */
export function tagChipStyle(tag: string, colors?: Record<string, string>): { backgroundColor: string; color: string; borderColor: string } | undefined {
  const color = getTagColor(tag, colors);
  if (!color) return undefined;
  return { backgroundColor: color, color: foregroundFor(color), borderColor: color };
}
