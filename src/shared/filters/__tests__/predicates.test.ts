import { describe, expect, it } from 'vitest'

import {
  matchesBool,
  matchesDateRange,
  matchesMulti,
  matchesMultiAny,
  matchesRange,
  matchesText,
} from '../predicates'
import { emptyValues, isFieldActive, readRange } from '../values'

/**
 * The rule the whole filter engine rests on: an unset field must be ignored.
 */
describe('unset means ignored', () => {
  it('passes every row when nothing is selected', () => {
    expect(matchesMulti([], null)).toBe(true)
    expect(matchesMultiAny([], undefined)).toBe(true)
    expect(matchesBool(undefined, false)).toBe(true)
    expect(matchesRange(undefined, null)).toBe(true)
    expect(matchesText(undefined, null)).toBe(true)
    expect(matchesDateRange(undefined, null)).toBe(true)
    expect(matchesDateRange({}, null)).toBe(true)
  })

  it('treats an emptied numeric bound as absent, not as zero', () => {
    // RHF hands back NaN for a cleared number input; read as 0 it would filter everything.
    expect(readRange({ price: { min: Number.NaN } }, 'price')).toBeUndefined()
    expect(readRange({ price: {} }, 'price')).toBeUndefined()
    expect(readRange({ price: { min: 0 } }, 'price')).toEqual({
      min: 0,
      max: undefined,
    })
  })

  it('reports a blank field as inactive', () => {
    const fields = [
      { kind: 'multiselect' as const, key: 'a' },
      { kind: 'numberRange' as const, key: 'b' },
      { kind: 'boolean' as const, key: 'c' },
      { kind: 'text' as const, key: 'd' },
      { kind: 'select' as const, key: 'e' },
    ]
    const blank = emptyValues(fields)
    for (const field of fields) expect(isFieldActive(field, blank)).toBe(false)
    expect(isFieldActive(fields[0], { a: ['x'] })).toBe(true)
    expect(isFieldActive(fields[2], { c: false })).toBe(true)
  })
})

describe('ranges and lists', () => {
  it('is inclusive on both ends', () => {
    expect(matchesRange({ min: 10, max: 20 }, 10)).toBe(true)
    expect(matchesRange({ min: 10, max: 20 }, 20)).toBe(true)
    expect(matchesRange({ min: 10, max: 20 }, 9)).toBe(false)
    expect(matchesRange({ min: 10 }, 1000)).toBe(true)
    expect(matchesRange({ max: 10 }, 1000)).toBe(false)
  })

  it('excludes a row with no value once a bound is set', () => {
    expect(matchesRange({ min: 1 }, null)).toBe(false)
  })

  it('matches a list column on overlap, not containment', () => {
    expect(matchesMultiAny(['a', 'b'], ['b'])).toBe(true)
    expect(matchesMultiAny(['a'], [])).toBe(false)
  })
})

describe('date range', () => {
  const iso = (s: string) => new Date(s).toISOString()

  it('snaps bounds to the LOCAL day at both ends', () => {
    // Both rows fall on the bound days; a naive comparison against the picker's own time of day
    // would drop the later one, and UTC day edges would shift the window by the venue's offset.
    const day = new Date(2026, 7, 26, 13, 0, 0)
    const early = iso(new Date(2026, 7, 26, 0, 30, 0).toISOString())
    const late = iso(new Date(2026, 7, 26, 23, 30, 0).toISOString())
    expect(matchesDateRange({ from: day, to: day }, early)).toBe(true)
    expect(matchesDateRange({ from: day, to: day }, late)).toBe(true)
  })

  it('supports open-ended ranges on either side', () => {
    const from = new Date(2026, 7, 20)
    const to = new Date(2026, 7, 20)
    const before = new Date(2026, 7, 19, 12).toISOString()
    const after = new Date(2026, 7, 21, 12).toISOString()
    expect(matchesDateRange({ from }, after)).toBe(true)
    expect(matchesDateRange({ from }, before)).toBe(false)
    expect(matchesDateRange({ to }, before)).toBe(true)
    expect(matchesDateRange({ to }, after)).toBe(false)
  })

  it('excludes an undated row once a bound is set', () => {
    expect(matchesDateRange({ from: new Date(2026, 0, 1) }, null)).toBe(false)
    expect(matchesDateRange({ from: new Date(2026, 0, 1) }, 'not-a-date')).toBe(
      false
    )
  })
})
