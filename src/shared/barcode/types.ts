/**
 * Product-agnostic barcode label renderer — types only.
 *
 * This module (and its siblings under `src/shared/barcode/`) must stay free of app-level
 * concerns: no auth, no i18n, no React, no currency math. `price` below is a pre-formatted
 * string for exactly that reason — the renderer must never guess a currency's minor-unit
 * exponent (the `/100` trap every LAK bug in this repo traces back to). Callers format money
 * themselves and hand down a string.
 */

/** Symbologies jsbarcode can actually draw. Excludes `QR` (2D, no linear encoder here),
 * `PLU` and `CUSTOM` (not real symbologies — `FormBarcodeInput`'s `BarcodeSymbology` carries
 * them for form validation, not for rendering). */
export type RenderableBarcodeSymbology =
  | 'EAN13'
  | 'EAN8'
  | 'UPCA'
  | 'UPCE'
  | 'CODE128'
  | 'CODE39'
  | 'ITF'

/** `AUTO` picks a symbology per item from the shape of its barcode value — see `pickSymbology`
 * in `barcode-encoder.ts`. */
export type BarcodeLabelSymbology = RenderableBarcodeSymbology | 'AUTO'

/** One label's worth of content. Fields beyond `barcode` are optional and pre-formatted —
 * this module draws strings, it doesn't derive them. */
export interface BarcodeLabelData {
  /** Stable key: filename fallback and the CSV join column in a bulk export. Not printed. */
  id: string
  /** The value to ENCODE. Never formatted, never normalized — CODE39 legally encodes `-`,
   * so trimming or reshaping this here would silently change what gets printed. */
  barcode: string
  name?: string
  sku?: string
  category?: string
  unit?: string
  /** Pre-formatted (e.g. "₭ 25,000"). See the module doc comment. */
  price?: string
  branch?: string
}

/** Which content rows a label shows, IN ORDER — order is what prints. `'barcode'` is the
 * human-readable digit row under the symbol (jsbarcode's `displayValue`); the symbol itself
 * is always drawn when a label is renderable. */
export type BarcodeLabelField =
  | 'name'
  | 'sku'
  | 'barcode'
  | 'category'
  | 'unit'
  | 'price'
  | 'branch'

export const BARCODE_LABEL_FIELD_ORDER: readonly BarcodeLabelField[] = [
  'name',
  'sku',
  'barcode',
  'category',
  'unit',
  'price',
  'branch',
]

export type BarcodeLabelSizeId =
  | 'L100x60'
  | 'L60x40'
  | 'L50x30'
  | 'L40x25'
  | 'L35x25'
  | 'CUSTOM'

export type BarcodeLabelDpi = 203 | 300 | 600

export interface BarcodeLabelConfig {
  size: BarcodeLabelSizeId
  customWidthMm: number
  customHeightMm: number
  dpi: BarcodeLabelDpi
  symbology: BarcodeLabelSymbology
  fields: BarcodeLabelField[]
  background: 'white' | 'transparent'
  /** When a value can't legally encode in the chosen symbology (an 8-char alphanumeric SKU
   * under EAN13, say) and the value fits CODE128, re-encode as CODE128 rather than skip the
   * item outright. */
  fallbackToCode128: boolean
  /** Token pattern for the archive filename, sans extension. See `label-filename.ts`. */
  filenamePattern: string
}

export type BarcodeLabelSkipReason =
  | 'no-barcode'
  | 'invalid'
  | 'too-small'
  | 'encode-failed'

export interface BarcodeLabelSkip {
  id: string
  reason: BarcodeLabelSkipReason
  /** i18n key from `validateBarcode`'s `barcode.invalid.*` contract, when `reason === 'invalid'`. */
  detailKey?: string
}

export interface RenderedBarcodeLabel {
  id: string
  fileName: string
  bytes: Uint8Array
  /** The symbology actually used — may differ from `config.symbology` after an AUTO pick or
   * a CODE128 fallback. */
  symbology: RenderableBarcodeSymbology
  downgraded: boolean
}

export class BarcodeRenderError extends Error {}
export class BarcodeTooSmallError extends BarcodeRenderError {}
