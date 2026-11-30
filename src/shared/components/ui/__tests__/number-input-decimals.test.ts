import { describe, expect, it } from 'vitest'

import {
  cleanDecimalInput,
  formatGrouped,
  formatGroupedInteger,
  formatGroupedTrimmed,
} from '../number-Input'

/**
 * The fractional-entry path.
 *
 * `NumberInput` was integer-only, which was invisible while every price in the app was
 * denominated in a zero-fraction currency. The moment an amount could be entered in
 * another currency, a two-decimal ฿425.50 became ฿425 on the way in — so these pin that a
 * currency's exponent survives both directions.
 */
describe('formatGrouped', () => {
  it('is byte-identical to the integer formatter at 0 decimals', () => {
    for (const n of [0, 5, 1234, 1_234_567, 425.5]) {
      expect(formatGrouped(n, 0)).toBe(formatGroupedInteger(n))
    }
  })

  it('pads to exactly the requested precision', () => {
    expect(formatGrouped(425.5, 2)).toBe('425.50')
    expect(formatGrouped(425, 2)).toBe('425.00')
  })

  it('keeps grouping separators alongside the fraction', () => {
    expect(formatGrouped(1_234_567.89, 2)).toBe('1,234,567.89')
  })

  it('truncates rather than rounds at 0 decimals — the pre-existing contract', () => {
    expect(formatGrouped(425.99, 0)).toBe('425')
  })
})

/**
 * The trimmed-display path used by quantity fields (`trimZeros`).
 *
 * A quantity is a 5dp `Float` end to end, but an operator who typed "1"
 * never meant "1.00000" — padding implies a precision nobody entered. Money keeps
 * `formatGrouped`'s padding; this is its sibling for everything that isn't money.
 */
describe('formatGroupedTrimmed', () => {
  it('is byte-identical to the integer formatter at 0 decimals — what makes a trimZeros pack-count field safe', () => {
    for (const n of [0, 5, 1234, 1_234_567, 425.5]) {
      expect(formatGroupedTrimmed(n, 0)).toBe(formatGroupedInteger(n))
    }
  })

  it('drops trailing zeros and keeps meaningful digits', () => {
    expect(formatGroupedTrimmed(1, 5)).toBe('1')
    expect(formatGroupedTrimmed(0.1, 5)).toBe('0.1')
    expect(formatGroupedTrimmed(10, 5)).toBe('10')
    expect(formatGroupedTrimmed(1.5, 5)).toBe('1.5')
    expect(formatGroupedTrimmed(0.12345, 5)).toBe('0.12345')
    expect(formatGroupedTrimmed(0, 5)).toBe('0')
  })

  it('keeps grouping separators alongside a trimmed fraction', () => {
    expect(formatGroupedTrimmed(1234.5, 5)).toBe('1,234.5')
    expect(formatGroupedTrimmed(1_234_567, 5)).toBe('1,234,567')
  })

  it('rounds float noise away at the precision cap', () => {
    expect(formatGroupedTrimmed(0.1 + 0.2, 5)).toBe('0.3')
    let acc = 0.1
    for (let i = 0; i < 7; i++) acc += 0.00001
    expect(formatGroupedTrimmed(acc, 5)).toBe('0.10007')
  })

  it('rounds rather than truncates past maxDecimals', () => {
    expect(formatGroupedTrimmed(0.123456789, 5)).toBe('0.12346')
  })

  it('never pads — the contract formatGrouped keeps for money', () => {
    expect(formatGroupedTrimmed(425, 2)).toBe('425')
    expect(formatGroupedTrimmed(425.5, 2)).toBe('425.5')
  })

  it('keeps a negative sign', () => {
    expect(formatGroupedTrimmed(-1.5, 5)).toBe('-1.5')
  })
})

describe('cleanDecimalInput', () => {
  it('keeps digits and a single decimal point', () => {
    expect(cleanDecimalInput('425.50', false)).toBe('425.50')
  })

  /*
   * The load-bearing case: mid-typing, the value is "425." — which is not yet a
   * number. Collapsing it to 425 here is what would make the fraction unreachable,
   * because the next keystroke would be appended to a string the field had rewritten.
   */
  it('preserves a trailing separator so the fraction stays reachable', () => {
    expect(cleanDecimalInput('425.', false)).toBe('425.')
  })

  it('folds a second separator into the fraction instead of dropping the input', () => {
    expect(cleanDecimalInput('425.5.0', false)).toBe('425.50')
  })

  it('strips letters, symbols and grouping separators', () => {
    expect(cleanDecimalInput('฿1,234.56 THB', false)).toBe('1234.56')
  })

  it('keeps a leading minus only where negatives are allowed', () => {
    expect(cleanDecimalInput('-12.5', true)).toBe('-12.5')
    expect(cleanDecimalInput('-12.5', false)).toBe('12.5')
  })

  it('returns an empty string for input with no digits', () => {
    expect(cleanDecimalInput('abc', false)).toBe('')
  })
})
