import type { BarcodeLabelSymbology, RenderableBarcodeSymbology } from './types'
import { BarcodeRenderError, BarcodeTooSmallError } from './types'

/**
 * jsbarcode's own `format` strings, looked up via `barcodes[format.toUpperCase()]` inside the
 * library. Every symbology here matches our name except UPC-A: jsbarcode's key for it is
 * `'UPC'`, not `'UPCA'` — a silent mismatch against `BarcodeSymbology`'s naming if not mapped
 * explicitly.
 */
const JSBARCODE_FORMAT: Record<RenderableBarcodeSymbology, string> = {
  EAN13: 'EAN13',
  EAN8: 'EAN8',
  UPCA: 'UPC',
  UPCE: 'UPCE',
  CODE128: 'CODE128',
  CODE39: 'CODE39',
  ITF: 'ITF',
}

const MIN_MODULE_PX = 2

/**
 * Lazy-loaded and cached: `jsbarcode` is code-split into its own chunk (see the `manualChunks`
 * branch added to `vite.config.ts` — without it Rollup's catch-all assigns the package to the
 * eagerly-loaded `vendor` chunk and this dynamic import buys nothing). Cached after the first
 * call so a 500-item bulk export doesn't re-resolve the import on every label.
 */
// Deliberately un-annotated: `typeof import('jsbarcode')` as a TYPE resolves to the module's
// `export =` shape directly, but the dynamic `import()` EXPRESSION resolves to a synthetic
// `{ default: ... }` wrapper — annotating this with the former mismatches the latter. Letting
// TS infer keeps the two in step.
let jsBarcodePromise: ReturnType<typeof loadJsBarcodeModule> | null = null
function loadJsBarcodeModule() {
  return import('jsbarcode')
}
function loadJsBarcode() {
  jsBarcodePromise ??= loadJsBarcodeModule()
  return jsBarcodePromise
}

/**
 * Picks a symbology from the shape of the value alone, for `config.symbology === 'AUTO'`.
 * 13 digits → EAN-13, 12 → UPC-A, 8 → EAN-8, an even-length all-digit run → ITF, otherwise
 * CODE128 (the only symbology here that accepts arbitrary ASCII, so it's the correct fallback
 * rather than a special case).
 */
export function pickSymbology(value: string): RenderableBarcodeSymbology {
  const v = value.trim()
  if (/^\d{13}$/.test(v)) return 'EAN13'
  if (/^\d{12}$/.test(v)) return 'UPCA'
  if (/^\d{8}$/.test(v)) return 'EAN8'
  if (/^\d+$/.test(v) && v.length % 2 === 0) return 'ITF'
  return 'CODE128'
}

/** CODE128 covers printable ASCII 1-80 chars — the same bound `validateBarcode('CODE128')`
 * checks — which is what makes it a safe universal fallback for the auto-downgrade path. */
function isCode128Encodable(value: string): boolean {
  if (value.length < 1 || value.length > 80) return false
  // Plain ASCII check without a regex control-character class (biome flags `\x00`-style
  // escapes even when the intent is a printable-ASCII range, not an actual control byte).
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 0x7f) return false
  }
  return true
}

export interface EncodeSymbolOptions {
  /** Horizontal space the bar symbol may occupy, in device px. */
  availableWidthPx: number
  barHeightPx: number
  displayValue: boolean
  fontSizePx: number
  textMarginPx: number
}

export interface EncodeBarcodeOptions extends EncodeSymbolOptions {
  requestedSymbology: BarcodeLabelSymbology
  fallbackToCode128: boolean
}

export interface EncodeResult {
  canvas: HTMLCanvasElement
  symbology: RenderableBarcodeSymbology
  downgraded: boolean
}

/**
 * Two-pass raster of one symbol.
 *
 * Pass 1 draws at `width: 1` purely to read the resulting canvas width, which for jsbarcode's
 * canvas renderer IS the module count. Pass 2 redraws at an INTEGER module width computed to
 * fill `availableWidthPx`. A fractional module width anti-aliases bar edges — visually subtle,
 * but exactly the kind of thing a scanner hesitates on or rejects outright. If even one module
 * can't reach `MIN_MODULE_PX`, this throws rather than emitting a symbol nothing can read.
 */
async function rasterizeSymbol(
  value: string,
  symbology: RenderableBarcodeSymbology,
  opts: EncodeSymbolOptions
): Promise<HTMLCanvasElement> {
  const { default: JsBarcode } = await loadJsBarcode()
  const format = JSBARCODE_FORMAT[symbology]

  const probe = document.createElement('canvas')
  try {
    JsBarcode(probe, value, {
      format,
      width: 1,
      height: 10,
      margin: 0,
      displayValue: false,
    })
  } catch (err) {
    throw new BarcodeRenderError(
      err instanceof Error ? err.message : 'invalid barcode value'
    )
  }

  const moduleCount = probe.width
  const modulePx = Math.floor(opts.availableWidthPx / Math.max(moduleCount, 1))
  if (modulePx < MIN_MODULE_PX) {
    throw new BarcodeTooSmallError(
      `${symbology} needs ${moduleCount} modules — only ${opts.availableWidthPx}px available`
    )
  }

  const final = document.createElement('canvas')
  JsBarcode(final, value, {
    format,
    width: modulePx,
    height: Math.max(1, Math.round(opts.barHeightPx)),
    margin: 0,
    displayValue: opts.displayValue,
    font: '"Noto Sans", monospace',
    fontSize: opts.fontSizePx,
    textMargin: opts.textMarginPx,
    background: 'transparent',
    lineColor: '#000000',
  })
  return final
}

/**
 * Encodes `value` to a symbol canvas, resolving `AUTO` and applying the CODE128 downgrade when
 * the requested/picked symbology can't encode the value or won't fit. Never returns a symbol
 * silently mis-encoded — every failure is a thrown `BarcodeRenderError`/`BarcodeTooSmallError`
 * for the caller to turn into a skipped-item reason.
 */
export async function encodeBarcode(
  value: string,
  opts: EncodeBarcodeOptions
): Promise<EncodeResult> {
  const symbology: RenderableBarcodeSymbology =
    opts.requestedSymbology === 'AUTO'
      ? pickSymbology(value)
      : opts.requestedSymbology

  try {
    const canvas = await rasterizeSymbol(value, symbology, opts)
    return { canvas, symbology, downgraded: false }
  } catch (err) {
    if (err instanceof BarcodeTooSmallError) throw err
    if (
      opts.fallbackToCode128 &&
      symbology !== 'CODE128' &&
      isCode128Encodable(value)
    ) {
      const canvas = await rasterizeSymbol(value, 'CODE128', opts)
      return { canvas, symbology: 'CODE128', downgraded: true }
    }
    throw err instanceof BarcodeRenderError
      ? err
      : new BarcodeRenderError(
          err instanceof Error ? err.message : 'encode failed'
        )
  }
}
