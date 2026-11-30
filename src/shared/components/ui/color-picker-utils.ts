/**
 * Hand-rolled colour maths for `color-picker.tsx`.
 *
 * Deliberately dependency-free: the `color` package is not a declared dependency of this app
 * (it resolves only transitively via the d3/recharts chain), and neither is `colord`,
 * `react-colorful` or `chroma-js`. Importing any of them here would be an undeclared dependency.
 *
 * Everything is pure, so the round-trip and edge cases are unit-tested directly in
 * `__tests__/color-picker-utils.test.ts` rather than through the component's JSX.
 */

/** Hue 0–360, saturation 0–1, value 0–1. */
export type Hsv = { h: number; s: number; v: number }

/** Neutral mid-blue — only used when there is nothing at all to seed the picker from. */
export const DEFAULT_HSV: Hsv = { h: 217, s: 0.76, v: 0.95 }

export const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n)

/**
 * Canonicalise user input to lowercase `#rrggbb`, or `null` if it isn't a colour we store.
 *
 * Accepts 3-digit shorthand, a missing `#`, surrounding whitespace and any casing. Rejects
 * 8-digit (alpha) hex rather than truncating it: this app stores six digits everywhere, and
 * silently dropping a pasted alpha channel would look like the picker had mangled the value.
 */
export function normalizeHex(input: string | null | undefined): string | null {
  if (!input) return null
  const raw = input.trim().replace(/^#/, '').toLowerCase()
  if (raw.length === 3) {
    return /^[0-9a-f]{3}$/.test(raw)
      ? `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`
      : null
  }
  if (raw.length === 6) return /^[0-9a-f]{6}$/.test(raw) ? `#${raw}` : null
  return null
}

/**
 * Six-digit only — no shorthand — for the LIVE keystroke path.
 *
 * `normalizeHex` is deliberately not used while typing: it accepts 3-digit shorthand, so a user
 * typing `ffa500` has a valid colour after three characters and the picker commits `#ffaaaa`,
 * teleporting the crosshair mid-word. Shorthand is still honoured, but only on blur.
 */
export function parseHexStrict(
  input: string | null | undefined
): string | null {
  if (!input) return null
  const raw = input.trim().replace(/^#/, '').toLowerCase()
  return raw.length === 6 && /^[0-9a-f]{6}$/.test(raw) ? `#${raw}` : null
}

/** `#rrggbb` (or any form `normalizeHex` accepts) to HSV. `null` when the input isn't a colour. */
export function hexToHsv(hex: string | null | undefined): Hsv | null {
  const normalized = normalizeHex(hex)
  if (!normalized) return null

  const r = Number.parseInt(normalized.slice(1, 3), 16) / 255
  const g = Number.parseInt(normalized.slice(3, 5), 16) / 255
  const b = Number.parseInt(normalized.slice(5, 7), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min

  // Hue is genuinely undefined for a grey (delta 0). Reporting 0 is the conventional choice;
  // the component keeps the previous hue in that case so the rail doesn't jump to red.
  let h = 0
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6
    else if (max === g) h = (b - r) / delta + 2
    else h = (r - g) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }

  return { h, s: max === 0 ? 0 : delta / max, v: max }
}

/** HSV to lowercase `#rrggbb`. Out-of-range input is clamped rather than rejected. */
export function hsvToHex({ h, s, v }: Hsv): string {
  const hue = ((h % 360) + 360) % 360
  const sat = clamp01(s)
  const val = clamp01(v)

  const c = val * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = val - c

  const [r, g, b] =
    hue < 60
      ? [c, x, 0]
      : hue < 120
        ? [x, c, 0]
        : hue < 180
          ? [0, c, x]
          : hue < 240
            ? [0, x, c]
            : hue < 300
              ? [x, 0, c]
              : [c, 0, x]

  const toByte = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')

  return `#${toByte(r)}${toByte(g)}${toByte(b)}`
}

/**
 * Where the crosshair sits inside the saturation/value square, as 0–1 fractions of its box.
 *
 * This is the exact inverse of `positionToSv`, which is the whole reason the picker works in
 * HSV rather than HSL: in HSV the square is a plain rectangle, so a colour dragged out and read
 * back lands on the same pixel. The position is always DERIVED from the colour — never stored —
 * so an externally-supplied value moves the crosshair.
 */
export function svToPosition({ s, v }: Pick<Hsv, 's' | 'v'>): {
  x: number
  y: number
} {
  return { x: clamp01(s), y: 1 - clamp01(v) }
}

/**
 * Inverse of `svToPosition`: a point in the square to saturation/value.
 *
 * Non-finite input collapses to 0 rather than propagating NaN — a square inside a closed
 * popover, or in jsdom, has a zero-sized rect, and the division that produces `x`/`y` is then
 * `0/0`.
 */
export function positionToSv(x: number, y: number): Pick<Hsv, 's' | 'v'> {
  const safeX = Number.isFinite(x) ? x : 0
  const safeY = Number.isFinite(y) ? y : 1
  return { s: clamp01(safeX), v: 1 - clamp01(safeY) }
}

/**
 * Relative luminance per WCAG 2.x, 0 (black) to 1 (white).
 *
 * Used only to decide whether a swatch needs a light or dark tick/label on top of it — a
 * category colour is user-chosen and can land anywhere, so the check mark has to adapt or it
 * disappears on half the palette.
 */
export function relativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex)
  if (!normalized) return 0
  const channel = (offset: number) => {
    const c = Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** `true` when dark foreground reads better on this colour than white. */
export function prefersDarkForeground(hex: string): boolean {
  return relativeLuminance(hex) > 0.45
}
