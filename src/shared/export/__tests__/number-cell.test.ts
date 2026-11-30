import { describe, expect, it } from 'vitest'

import { toNumberCell, toNumberText } from '../number-cell'

/**
 * The "no trailing .00" rule, which is the one formatting promise the export makes.
 *
 * It matters most for LAK: kip has no minor unit, so a price is 25000 and a cell reading 250.00
 * is not a formatting quibble, it is a number wrong by two orders of magnitude.
 */
describe('toNumberCell', () => {
  it('keeps integers as integers', () => {
    expect(toNumberCell(25000)).toBe(25000)
    expect(toNumberCell(0)).toBe(0)
    expect(toNumberCell(-3)).toBe(-3)
  })

  it('keeps real decimals, and only the digits that are real', () => {
    expect(toNumberCell(2.5)).toBe(2.5)
    expect(toNumberCell(0.001)).toBe(0.001)
  })

  it('never widens an integer to a fixed decimal', () => {
    // The failure this guards: `Number(v.toFixed(2))` would still be 25000 here, but writing the
    // STRING '25000.00' would not — so the value must stay a number all the way to the cell.
    expect(String(toNumberCell(25000))).toBe('25000')
    expect(toNumberText(25000)).toBe('25000')
    expect(toNumberText(2.5)).toBe('2.5')
  })

  it('strips binary-float noise', () => {
    expect(toNumberCell(0.1 + 0.2)).toBe(0.3)
    expect(toNumberCell(2.9999999999999996)).toBe(3)
  })

  it('maps absent and unusable values to an empty cell, not zero', () => {
    // A blank cost and a genuine zero cost are different facts; collapsing them would rewrite
    // data on the way back through the importer.
    expect(toNumberCell(null)).toBeNull()
    expect(toNumberCell(undefined)).toBeNull()
    expect(toNumberCell('')).toBeNull()
    expect(toNumberCell(Number.NaN)).toBeNull()
    expect(toNumberCell(Number.POSITIVE_INFINITY)).toBeNull()
    expect(toNumberText(null)).toBe('')
  })

  it('parses numeric strings', () => {
    expect(toNumberCell('25000')).toBe(25000)
    expect(toNumberCell('2.50')).toBe(2.5)
  })
})
