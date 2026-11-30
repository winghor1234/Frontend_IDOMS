import type { BarcodeLabelDpi, BarcodeLabelSizeId } from './types'

export interface BarcodeLabelSizePreset {
  id: Exclude<BarcodeLabelSizeId, 'CUSTOM'>
  widthMm: number
  heightMm: number
}

/**
 * The full ladder, largest to smallest. Two source mockups disagreed on which three sizes to
 * offer (60×40 / 50×30 / 35×25 vs. 60×40 / 40×25 / 100×60) — they're both partial samplings of
 * the same die-cut thermal roll-stock ladder, so this ships the union. `CUSTOM` (see
 * `CUSTOM_SIZE_BOUNDS_MM`) is what actually resolves the disagreement: no one is blocked by
 * roll stock neither mockup guessed.
 */
export const BARCODE_LABEL_SIZE_PRESETS: readonly BarcodeLabelSizePreset[] = [
  { id: 'L100x60', widthMm: 100, heightMm: 60 },
  { id: 'L60x40', widthMm: 60, heightMm: 40 },
  { id: 'L50x30', widthMm: 50, heightMm: 30 },
  { id: 'L40x25', widthMm: 40, heightMm: 25 },
  { id: 'L35x25', widthMm: 35, heightMm: 25 },
]

/** 60×40 is the only size both mockups agreed on, and the most common die-cut roll size in
 * SEA retail — the safe default for a first-time export. */
export const DEFAULT_BARCODE_LABEL_SIZE: Exclude<BarcodeLabelSizeId, 'CUSTOM'> =
  'L60x40'

export const CUSTOM_SIZE_BOUNDS_MM = { min: 10, max: 200 }

export const BARCODE_LABEL_DPI_OPTIONS: readonly BarcodeLabelDpi[] = [
  203, 300, 600,
]

/** 300dpi is the default: the same PNG is as often pasted into a document or printed on A4 as
 * sent to a thermal printer. 203dpi is offered because it's the near-universal thermal
 * resolution (Zebra ZD220/ZD230, TSC, Xprinter) for shops targeting a specific label printer. */
export const DEFAULT_BARCODE_LABEL_DPI: BarcodeLabelDpi = 300

export function resolveLabelSizeMm(
  size: BarcodeLabelSizeId,
  customWidthMm: number,
  customHeightMm: number
): { widthMm: number; heightMm: number } {
  if (size === 'CUSTOM') {
    const { min, max } = CUSTOM_SIZE_BOUNDS_MM
    return {
      widthMm: clamp(customWidthMm, min, max),
      heightMm: clamp(customHeightMm, min, max),
    }
  }
  const preset = BARCODE_LABEL_SIZE_PRESETS.find((p) => p.id === size)
  return preset
    ? { widthMm: preset.widthMm, heightMm: preset.heightMm }
    : { widthMm: 60, heightMm: 40 }
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function mmToPx(mm: number, dpi: number): number {
  return Math.round((mm / 25.4) * dpi)
}
