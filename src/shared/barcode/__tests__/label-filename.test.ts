import { describe, expect, it } from 'vitest'

import {
  asciiStem,
  DEFAULT_FILENAME_PATTERN,
  resolveFilenamePattern,
  uniqueFilename,
} from '../label-filename'

describe('asciiStem', () => {
  it('lowercases and hyphenates', () => {
    expect(asciiStem('Takeaway Boxes')).toBe('takeaway-boxes')
  })

  it('strips non-ASCII (Lao) content entirely', () => {
    expect(asciiStem('ກ່ອງໃສ່ອາຫານ')).toBe('')
  })

  it('collapses punctuation runs to one hyphen and trims edges', () => {
    expect(asciiStem('  FP--BOX__075!! ')).toBe('fp-box-075')
  })

  it('caps length', () => {
    expect(asciiStem('a'.repeat(100), 40)).toHaveLength(40)
  })
})

describe('resolveFilenamePattern', () => {
  it('resolves the default pattern', () => {
    const result = resolveFilenamePattern(
      DEFAULT_FILENAME_PATTERN,
      {
        sku: 'FP-BOX-075',
        barcode: '8851234567890',
        item_name: 'Takeaway boxes',
      },
      'inv_1'
    )
    expect(result).toBe('fp-box-075-8851234567890-takeaway-boxes')
  })

  it('drops empty tokens without leaving stray separators', () => {
    const result = resolveFilenamePattern(
      '{sku}_{barcode}_{item_name}',
      { barcode: '123', item_name: 'X' },
      'inv_2'
    )
    expect(result).toBe('123-x')
  })

  it('falls back to the id when every token resolves empty', () => {
    const result = resolveFilenamePattern(
      '{item_name}',
      { item_name: 'ກ່ອງໃສ່ອາຫານ' }, // Lao-only name asciiStems to nothing
      'inv_42'
    )
    expect(result).toBe('inv-42')
  })

  it('substitutes {date} and {index}', () => {
    const result = resolveFilenamePattern(
      '{index}_{date}',
      { date: '2026-09-04', index: 3 },
      'inv_3'
    )
    expect(result).toBe('3-2026-09-04')
  })

  it('ignores unknown tokens', () => {
    const result = resolveFilenamePattern(
      '{sku}_{bogus}',
      { sku: 'ABC' },
      'inv_4'
    )
    expect(result).toBe('abc')
  })
})

describe('uniqueFilename', () => {
  it('returns the bare stem on first use', () => {
    const used = new Map<string, number>()
    expect(uniqueFilename('sugar', used)).toBe('sugar')
  })

  it('disambiguates repeats with a numeric suffix', () => {
    const used = new Map<string, number>()
    expect(uniqueFilename('sugar', used)).toBe('sugar')
    expect(uniqueFilename('sugar', used)).toBe('sugar-2')
    expect(uniqueFilename('sugar', used)).toBe('sugar-3')
  })

  it('tracks distinct stems independently', () => {
    const used = new Map<string, number>()
    expect(uniqueFilename('sugar', used)).toBe('sugar')
    expect(uniqueFilename('salt', used)).toBe('salt')
    expect(uniqueFilename('sugar', used)).toBe('sugar-2')
  })
})
