import { describe, expect, it } from 'vitest'

import {
  BARCODE_LABEL_SIZE_PRESETS,
  CUSTOM_SIZE_BOUNDS_MM,
  DEFAULT_BARCODE_LABEL_DPI,
  DEFAULT_BARCODE_LABEL_SIZE,
  mmToPx,
  resolveLabelSizeMm,
} from '../label-sizes'

describe('resolveLabelSizeMm', () => {
  it('resolves a known preset', () => {
    expect(resolveLabelSizeMm('L60x40', 0, 0)).toEqual({
      widthMm: 60,
      heightMm: 40,
    })
  })

  it('resolves CUSTOM to the given dimensions within bounds', () => {
    expect(resolveLabelSizeMm('CUSTOM', 70, 45)).toEqual({
      widthMm: 70,
      heightMm: 45,
    })
  })

  it('clamps CUSTOM dimensions to the min/max bounds', () => {
    const { min, max } = CUSTOM_SIZE_BOUNDS_MM
    expect(resolveLabelSizeMm('CUSTOM', 1, 999)).toEqual({
      widthMm: min,
      heightMm: max,
    })
  })

  it('clamps non-finite CUSTOM input to the minimum', () => {
    expect(resolveLabelSizeMm('CUSTOM', Number.NaN, Number.NaN)).toEqual({
      widthMm: CUSTOM_SIZE_BOUNDS_MM.min,
      heightMm: CUSTOM_SIZE_BOUNDS_MM.min,
    })
  })

  it('the default preset is present in the ladder', () => {
    expect(
      BARCODE_LABEL_SIZE_PRESETS.some(
        (p) => p.id === DEFAULT_BARCODE_LABEL_SIZE
      )
    ).toBe(true)
  })
})

describe('mmToPx', () => {
  it('converts 60x40mm at 300dpi to the expected pixel dimensions', () => {
    expect(mmToPx(60, 300)).toBe(709)
    expect(mmToPx(40, 300)).toBe(472)
  })

  it('uses the default dpi sanely', () => {
    expect(mmToPx(25.4, DEFAULT_BARCODE_LABEL_DPI)).toBe(
      DEFAULT_BARCODE_LABEL_DPI
    )
  })
})
