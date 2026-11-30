import { describe, expect, it } from 'vitest'
import { toQuery } from '../query-string'

describe('toQuery', () => {
  it('returns an empty string when there is nothing to send', () => {
    expect(toQuery(undefined)).toBe('')
    expect(toQuery({})).toBe('')
    expect(toQuery({ search: undefined, status: null, sort: '' })).toBe('')
  })

  it('prefixes a `?` so the result concatenates onto a bare path', () => {
    expect(toQuery({ page: 2 })).toBe('?page=2')
  })

  it('omits empty strings so an empty search box does not send `search=`', () => {
    // The backend types `search` as z.string().min(1) — `search=` is a 400, not a no-op.
    expect(toQuery({ search: '', page: 1 })).toBe('?page=1')
  })

  it('emits 0 and false, which the hand-rolled blocks used to drop', () => {
    // `price_min: 0` is a real floor and `on_sale: false` is a real filter; treating
    // them as absent silently widened the result set.
    expect(toQuery({ price_min: 0 })).toBe('?price_min=0')
    expect(toQuery({ on_sale: false })).toBe('?on_sale=false')
  })

  it('appends one entry per array item and omits empty arrays', () => {
    // The backend's `repeatedIds` expects repeated keys, not a comma-joined string.
    expect(toQuery({ category_id: ['1', '2'] })).toBe(
      '?category_id=1&category_id=2'
    )
    expect(toQuery({ category_id: [] })).toBe('')
  })

  it('skips holes inside an array rather than sending empty entries', () => {
    expect(toQuery({ branch_id: ['1', '', '2'] })).toBe(
      '?branch_id=1&branch_id=2'
    )
  })

  it('emits flag keys only when truthy, never as `false`', () => {
    // Load-bearing: `archived` is an optional queryBool, so `archived=false` filters
    // to rows that are NOT archived while omitting it applies no filter. Emitting
    // `false` here would turn "show everything" into "show only the negatives".
    const flags = ['archived'] as const
    expect(toQuery({ archived: true }, { flags })).toBe('?archived=true')
    expect(toQuery({ archived: false }, { flags })).toBe('')
    expect(toQuery({ archived: undefined }, { flags })).toBe('')
  })

  it('leaves non-flag keys on the default rule when flags are given', () => {
    expect(
      toQuery(
        { mark_as_new: false, on_sale: false },
        { flags: ['mark_as_new'] }
      )
    ).toBe('?on_sale=false')
  })

  it('percent-encodes values, spacing them as `+` like URLSearchParams always did', () => {
    // Lao search terms must survive the round trip. The `+` (not `%20`) is the
    // form-urlencoded spelling `URLSearchParams` produces and Express's query parser
    // decodes back to a space — the blocks this replaces emitted the same bytes.
    expect(toQuery({ search: 'ດອກ ຈຳປາ' })).toBe(
      '?search=%E0%BA%94%E0%BA%AD%E0%BA%81+%E0%BA%88%E0%BA%B3%E0%BA%9B%E0%BA%B2'
    )
  })
})
