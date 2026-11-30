import { buildQrMatrix, FINDER_SIZE, QUIET_ZONE } from './qr-matrix'
import type { QrCodeStyle, QrEyeStyle, QrModuleStyle } from './qr-style'

/**
 * The one QR renderer. Screen preview and print both come through here, so a badge can never
 * show one thing and print another.
 *
 * SVG, not canvas. A print layout scales the badge by a fractional factor, and a raster
 * resampled to a non-integer module size softens every edge. Vector modules land on device
 * pixels at any scale, and the browser's own Save-as-PDF keeps them as vectors.
 *
 * Output is one `<path>` per colour rather than an element per module: a version-8 symbol is
 * ~2,000 modules, and 2,000 DOM nodes × 24 cards is a preview that visibly stutters.
 */

/** Gap between adjacent dots, in module units, so DOT reads as dots and not as a mesh. */
const DOT_INSET = 0.05
/** Corner radius for ROUNDED modules. Deliberately under 0.5 — at 0.5 they become circles. */
const ROUNDED_R = 0.3

/** The knock-out plate is bigger than the logo so the logo's edge never touches a module. */
const LOGO_PLATE_PAD = 1.3

const HEX_COLOR = /^#[0-9a-f]{6}$/i
/** `data:image/...` only — see `safeLogoHref`. */
const DATA_IMAGE = /^data:image\/[a-z+.-]+;/i

/**
 * Everything below is interpolated straight into markup that the caller renders with
 * `dangerouslySetInnerHTML`, so it is sanitised HERE rather than trusted to have been normalised
 * upstream.
 */
function safeColor(raw: string, fallback: string): string {
  return HEX_COLOR.test(raw) ? raw : fallback
}

/**
 * A logo href must be an inline image. Anything else is either an injection attempt or — far
 * more likely — a remote URL that would render blank once rasterised, so dropping it here turns a
 * silent, print-time failure into a visibly absent logo.
 */
function safeLogoHref(raw: string): string | null {
  return DATA_IMAGE.test(raw) ? raw : null
}

function squarePath(x: number, y: number): string {
  return `M${x} ${y}h1v1h-1Z`
}

function roundedPath(x: number, y: number, r: number): string {
  return (
    `M${x + r} ${y}h${1 - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}` +
    `v${1 - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `h${-(1 - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
    `v${-(1 - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
  )
}

function circlePath(x: number, y: number): string {
  const r = 0.5 - DOT_INSET
  const cx = x + 0.5
  const cy = y + 0.5
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
}

function modulePath(style: QrModuleStyle, x: number, y: number): string {
  if (style === 'DOT') return circlePath(x, y)
  if (style === 'ROUNDED') return roundedPath(x, y, ROUNDED_R)
  return squarePath(x, y)
}

/** A rounded rectangle of arbitrary size — the eyes' three concentric rings. */
function boxPath(x: number, y: number, size: number, r: number): string {
  if (r <= 0) return `M${x} ${y}h${size}v${size}h${-size}Z`
  return (
    `M${x + r} ${y}h${size - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}` +
    `v${size - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `h${-(size - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
    `v${-(size - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
  )
}

/** Corner radii for the three concentric eye rings, in module units. */
function eyeRadii(style: QrEyeStyle): {
  outer: number
  mid: number
  inner: number
} {
  if (style === 'CIRCLE') return { outer: 3.5, mid: 2.5, inner: 1.5 }
  if (style === 'ROUNDED') return { outer: 1.75, mid: 1.25, inner: 0.75 }
  return { outer: 0, mid: 0, inner: 0 }
}

export interface QrSvgOptions {
  /** Already a `data:` URI. A remote URL renders blank once rasterised. */
  logoDataUrl?: string | null
}

/**
 * Render `text` as a styled SVG string.
 *
 * The three finder squares are skipped by the module walk and drawn as eyes, so a dot or rounded
 * style never deforms the patterns a scanner uses to locate and orient the symbol. Timing and
 * alignment patterns ARE styled: those are found by position, and a module centred on grid reads
 * correctly whatever shape it is drawn with.
 */
export function renderQrSvg(
  text: string,
  design: QrCodeStyle,
  { logoDataUrl }: QrSvgOptions = {}
): string {
  const m = buildQrMatrix(text, design.code_ecc)
  const span = m.size + QUIET_ZONE * 2
  const fg = safeColor(design.code_fg, '#111111')
  const bg = safeColor(design.code_bg, '#ffffff')

  const modules: string[] = []
  for (let row = 0; row < m.size; row++) {
    for (let col = 0; col < m.size; col++) {
      if (!m.get(row, col) || m.isFinder(row, col)) continue
      modules.push(
        modulePath(design.code_module, col + QUIET_ZONE, row + QUIET_ZONE)
      )
    }
  }

  // Each eye is three concentric rings painted outside-in: a 7×7 dark box, a 5×5 gap in the
  // background colour, then the 3×3 dark centre. They are painted rather than punched with an
  // even-odd path because two solid shapes are far easier to reason about, but that makes PAINT
  // ORDER load-bearing: batching the outer box and the centre dot into one `fill="fg"` path puts
  // the gap on top of the centre, leaving a hollow eye that no scanner can locate. Hence three
  // layers, not two. Still a constant three paths, so nothing is lost.
  const r = eyeRadii(design.code_eye)
  const eyesOuter: string[] = []
  const eyesGap: string[] = []
  const eyesCentre: string[] = []
  for (const o of m.finderOrigins()) {
    const x = o.col + QUIET_ZONE
    const y = o.row + QUIET_ZONE
    eyesOuter.push(boxPath(x, y, FINDER_SIZE, r.outer))
    eyesGap.push(boxPath(x + 1, y + 1, FINDER_SIZE - 2, r.mid))
    eyesCentre.push(boxPath(x + 2, y + 2, FINDER_SIZE - 4, r.inner))
  }

  const parts = [
    `<rect width="${span}" height="${span}" fill="${bg}"/>`,
    `<path fill="${fg}" d="${modules.join('')}"/>`,
    `<path fill="${fg}" d="${eyesOuter.join('')}"/>`,
    `<path fill="${bg}" d="${eyesGap.join('')}"/>`,
    `<path fill="${fg}" d="${eyesCentre.join('')}"/>`,
  ]

  const logoHref =
    design.code_logo && logoDataUrl ? safeLogoHref(logoDataUrl) : null
  if (logoHref) parts.push(logoLayer(span, m.size, design, logoHref, bg))

  // `shape-rendering="crispEdges"` is deliberately NOT set: it defeats antialiasing on the
  // rounded and dot styles, and at print resolution the modules land on pixel boundaries anyway.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${span} ${span}" ` +
    `width="100%" height="100%" shape-rendering="geometricPrecision">${parts.join('')}</svg>`
  )
}

/**
 * The centre logo: a background plate that knocks modules out, with the logo drawn inside it.
 *
 * The PLATE is what the error-correction budget is spent on, so keep `LOGO_PLATE_PAD` in step with
 * any coverage maths a caller does to decide how large a logo is safe.
 *
 * The scale is a fraction of the SYMBOL, not of the rendered span. Sizing it off the span made
 * the same slider position cover a different share of the symbol at every QR version — the quiet
 * zone is a fixed 8 modules, so it is a larger part of a small symbol — and left every safety
 * figure roughly 1.5× optimistic.
 */
function logoLayer(
  span: number,
  symbol: number,
  design: QrCodeStyle,
  logoDataUrl: string,
  bg: string
): string {
  const logo = symbol * (design.code_logo_scale_pct / 100)
  const plate = logo * LOGO_PLATE_PAD
  const plateXy = (span - plate) / 2
  const logoXy = (span - logo) / 2
  return (
    `<rect x="${plateXy}" y="${plateXy}" width="${plate}" height="${plate}" ` +
    `rx="${plate * 0.18}" fill="${bg}"/>` +
    `<image x="${logoXy}" y="${logoXy}" width="${logo}" height="${logo}" ` +
    `preserveAspectRatio="xMidYMid meet" href="${logoDataUrl}"/>`
  )
}
