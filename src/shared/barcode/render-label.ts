import { encodeBarcode } from './barcode-encoder'
import { fitText, type Measure, wrapText } from './fit-text'
import { prepareLabelFonts } from './label-fonts'
import { mmToPx, resolveLabelSizeMm } from './label-sizes'
import {
  type BarcodeLabelConfig,
  type BarcodeLabelData,
  type BarcodeLabelField,
  BarcodeRenderError,
  type RenderableBarcodeSymbology,
} from './types'

const PADDING_MM = 2
/** Floor left for the barcode symbol itself once header text is laid out. EAN-13 needs ~30mm
 * of width at the ISO-minimum 80% magnification — this is a vertical floor, not that one, but
 * it exists for the same reason: a label that keeps every text row and starves the barcode to
 * nothing is a label nobody can scan. */
const MIN_BARCODE_MM = 8
const HEADER_ROW_GAP_MM = 0.6
const PRE_BARCODE_GAP_MM = 0.8
const FONT_FAMILY = '"Noto Sans", system-ui, sans-serif'
const DIGITS_FONT_SIZE_MM = 1.8
const DIGITS_MARGIN_MM = 0.4

type RowKind = 'name' | 'meta1' | 'meta2' | 'price'

interface RowSpec {
  kind: RowKind
  text: string
  weight: number
  sizeMm: number
  maxLines: number
}

/** Priority order for dropping optional rows when the header doesn't fit above
 * `MIN_BARCODE_MM`. `name` is never in this list — it degrades to one line instead (see
 * `resolveHeaderLayout`) rather than disappearing. */
const DROP_ORDER: RowKind[] = ['price', 'meta2', 'meta1']

/**
 * Turns enabled fields + data into candidate header rows. Meta fields are composed onto shared
 * lines (SKU · category, unit · branch) rather than one row each — four independent rows on a
 * 40mm-tall label leaves ~8mm for the barcode and it stops scanning; composing is what makes
 * the small presets viable. A row is omitted entirely when nothing in it has content, so
 * enabling a field the item lacks a value for costs nothing.
 */
function buildCandidateRows(
  data: BarcodeLabelData,
  fields: readonly BarcodeLabelField[]
): RowSpec[] {
  const has = (f: BarcodeLabelField) => fields.includes(f)
  const join = (parts: (string | undefined)[]) =>
    parts.filter((v): v is string => !!v && v.trim() !== '').join(' · ')

  const rows: RowSpec[] = []
  if (has('name') && data.name) {
    rows.push({
      kind: 'name',
      text: data.name,
      weight: 600,
      sizeMm: 3.0,
      maxLines: 2,
    })
  }
  const meta1 = join([
    has('sku') ? data.sku : undefined,
    has('category') ? data.category : undefined,
  ])
  if (meta1)
    rows.push({
      kind: 'meta1',
      text: meta1,
      weight: 400,
      sizeMm: 2.2,
      maxLines: 1,
    })

  const meta2 = join([
    has('unit') ? data.unit : undefined,
    has('branch') ? data.branch : undefined,
  ])
  if (meta2)
    rows.push({
      kind: 'meta2',
      text: meta2,
      weight: 400,
      sizeMm: 2.2,
      maxLines: 1,
    })

  if (has('price') && data.price) {
    rows.push({
      kind: 'price',
      text: data.price,
      weight: 600,
      sizeMm: 3.4,
      maxLines: 1,
    })
  }
  return rows
}

interface LaidOutRow {
  kind: RowKind
  lines: string[]
  weight: number
  fontPx: number
  lineHeightPx: number
}

function layOutRows(
  rows: RowSpec[],
  ctx: CanvasRenderingContext2D,
  maxWidthPx: number,
  dpi: number
): LaidOutRow[] {
  return rows.map((spec) => {
    const fontPx = Math.max(7, mmToPx(spec.sizeMm, dpi))
    ctx.font = `${spec.weight} ${fontPx}px ${FONT_FAMILY}`
    const measure: Measure = (s) => ctx.measureText(s).width
    const lines =
      spec.maxLines > 1
        ? wrapText(spec.text, maxWidthPx, measure, spec.maxLines)
        : [fitText(spec.text, maxWidthPx, measure)]
    return {
      kind: spec.kind,
      lines,
      weight: spec.weight,
      fontPx,
      lineHeightPx: Math.round(fontPx * 1.25),
    }
  })
}

function headerHeightPx(rows: LaidOutRow[], gapPx: number): number {
  if (rows.length === 0) return 0
  const lineTotal = rows.reduce(
    (sum, r) => sum + r.lines.length * r.lineHeightPx,
    0
  )
  return lineTotal + gapPx * (rows.length - 1)
}

/**
 * Lays out the header block, dropping optional rows (price, then unit·branch, then SKU·category
 * — never the name) until it fits above the `MIN_BARCODE_MM` floor. If the name alone still
 * doesn't fit at two lines once nothing else is left to drop, it degrades to one truncated line
 * rather than eating further into the barcode's space.
 */
function resolveHeaderLayout(
  data: BarcodeLabelData,
  fields: readonly BarcodeLabelField[],
  ctx: CanvasRenderingContext2D,
  innerWidthPx: number,
  innerHeightPx: number,
  dpi: number
): LaidOutRow[] {
  let candidates = buildCandidateRows(data, fields)
  const gapPx = mmToPx(HEADER_ROW_GAP_MM, dpi)
  const budgetPx =
    innerHeightPx - mmToPx(MIN_BARCODE_MM + PRE_BARCODE_GAP_MM, dpi)

  let laidOut = layOutRows(candidates, ctx, innerWidthPx, dpi)

  for (const dropKind of DROP_ORDER) {
    if (headerHeightPx(laidOut, gapPx) <= budgetPx) break
    if (!candidates.some((r) => r.kind === dropKind)) continue
    candidates = candidates.filter((r) => r.kind !== dropKind)
    laidOut = layOutRows(candidates, ctx, innerWidthPx, dpi)
  }

  if (headerHeightPx(laidOut, gapPx) > budgetPx) {
    const nameSpec = candidates.find((r) => r.kind === 'name')
    if (nameSpec && nameSpec.maxLines > 1) {
      nameSpec.maxLines = 1
      laidOut = layOutRows(candidates, ctx, innerWidthPx, dpi)
    }
  }

  return laidOut
}

interface DrawnLabel {
  canvas: HTMLCanvasElement
  symbology: RenderableBarcodeSymbology | null
  downgraded: boolean
}

async function drawLabel(
  data: BarcodeLabelData,
  config: BarcodeLabelConfig
): Promise<DrawnLabel> {
  const { widthMm, heightMm } = resolveLabelSizeMm(
    config.size,
    config.customWidthMm,
    config.customHeightMm
  )
  const dpi = config.dpi
  const width = mmToPx(widthMm, dpi)
  const height = mmToPx(heightMm, dpi)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new BarcodeRenderError('2d context unavailable')

  // Colours are hard-coded, not theme tokens: paper is paper. A dark-mode CSS variable here
  // would print a dark rectangle on a real label. `transparent` leaves the alpha channel
  // untouched, but most thermal drivers render alpha as black, so `white` is the config default.
  if (config.background === 'white') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }

  const padPx = mmToPx(PADDING_MM, dpi)
  const inner = {
    x: padPx,
    y: padPx,
    w: width - 2 * padPx,
    h: height - 2 * padPx,
  }

  const headerRows = resolveHeaderLayout(
    data,
    config.fields,
    ctx,
    inner.w,
    inner.h,
    dpi
  )
  await prepareLabelFonts(headerRows.flatMap((r) => r.lines))

  ctx.fillStyle = '#000000'
  ctx.textBaseline = 'top'
  const gapPx = mmToPx(HEADER_ROW_GAP_MM, dpi)
  let cursorY = inner.y
  for (const row of headerRows) {
    ctx.font = `${row.weight} ${row.fontPx}px ${FONT_FAMILY}`
    for (const line of row.lines) {
      ctx.fillText(line, inner.x, cursorY)
      cursorY += row.lineHeightPx
    }
    cursorY += gapPx
  }
  if (headerRows.length > 0) cursorY -= gapPx

  const barcodeTop = cursorY + mmToPx(PRE_BARCODE_GAP_MM, dpi)
  const barcodeBox = {
    x: inner.x,
    y: barcodeTop,
    w: inner.w,
    h: Math.max(1, inner.y + inner.h - barcodeTop),
  }

  if (data.barcode.trim() === '') {
    // Defensive floor only — the module-side adapter is responsible for filtering items with
    // no barcode value out before this is ever reached.
    return { canvas, symbology: null, downgraded: false }
  }

  const showDigits = config.fields.includes('barcode')
  const fontSizePx = Math.max(6, mmToPx(DIGITS_FONT_SIZE_MM, dpi))
  const textMarginPx = Math.round(mmToPx(DIGITS_MARGIN_MM, dpi))
  // Mirrors jsbarcode's own `getEncodingHeight` exactly (height + fontSize + textMargin, with
  // margins zeroed): with `margin: 0` passed to the encoder, its rendered canvas height comes
  // out to precisely `barHeightPx + digitsHeightPx` — i.e. `barcodeBox.h` — so the symbol never
  // silently grows past its box.
  const digitsHeightPx = showDigits ? fontSizePx + textMarginPx : 0
  const barHeightPx = Math.max(1, barcodeBox.h - digitsHeightPx)

  const encoded = await encodeBarcode(data.barcode, {
    availableWidthPx: barcodeBox.w,
    barHeightPx,
    displayValue: showDigits,
    fontSizePx,
    textMarginPx,
    requestedSymbology: config.symbology,
    fallbackToCode128: config.fallbackToCode128,
  })

  // Centred, 1:1 — no scaling. Scaling a rasterized barcode (even up) re-samples bar edges
  // and is exactly what the two-pass integer-module encode in `barcode-encoder.ts` exists to
  // avoid. A human-readable text row wider than the bars themselves can make the encoded
  // canvas slightly wider than `barcodeBox.w`; centring lets it bleed evenly into the label's
  // padding rather than clip one side, which is the more forgiving failure for a rare edge case.
  const drawX = barcodeBox.x + (barcodeBox.w - encoded.canvas.width) / 2
  const drawY =
    barcodeBox.y + Math.max(0, (barcodeBox.h - encoded.canvas.height) / 2)
  ctx.drawImage(encoded.canvas, Math.round(drawX), Math.round(drawY))

  return {
    canvas,
    symbology: encoded.symbology,
    downgraded: encoded.downgraded,
  }
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new BarcodeRenderError('canvas.toBlob returned null'))
    }, 'image/png')
  })
}

export interface RenderedLabelMeta {
  /** `null` only in the defensive no-barcode-value floor case — callers should have already
   * filtered those out before rendering. */
  symbology: RenderableBarcodeSymbology | null
  downgraded: boolean
}

export interface RenderedLabelDataUrl extends RenderedLabelMeta {
  dataUrl: string
}

export interface RenderedLabelBlob extends RenderedLabelMeta {
  blob: Blob
}

/** PNG data URL — for the live preview and the single-item detail-page download. Prefer
 * `renderBarcodeLabelBlob` for bulk work: base64 is ~33% larger in memory and needs an `atob`
 * round-trip to get back to bytes for a ZIP entry. */
export async function renderBarcodeLabel(
  data: BarcodeLabelData,
  config: BarcodeLabelConfig
): Promise<RenderedLabelDataUrl> {
  const { canvas, symbology, downgraded } = await drawLabel(data, config)
  return { dataUrl: canvas.toDataURL('image/png'), symbology, downgraded }
}

/** PNG Blob — the bulk-export path. */
export async function renderBarcodeLabelBlob(
  data: BarcodeLabelData,
  config: BarcodeLabelConfig
): Promise<RenderedLabelBlob> {
  const { canvas, symbology, downgraded } = await drawLabel(data, config)
  const blob = await canvasToBlob(canvas)
  return { blob, symbology, downgraded }
}
