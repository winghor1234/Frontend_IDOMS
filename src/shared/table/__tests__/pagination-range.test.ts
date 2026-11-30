import { describe, expect, it } from 'vitest'

import { ELLIPSIS, getPaginationRange } from '../pagination-range'

describe('getPaginationRange', () => {
  it('returns nothing for zero pages and a single page for one page', () => {
    expect(getPaginationRange(1, 0)).toEqual([])
    expect(getPaginationRange(1, 1)).toEqual([1])
  })

  it('lists every page when the total fits without ellipsis', () => {
    expect(getPaginationRange(1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(getPaginationRange(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('shows a trailing ellipsis when the current page is near the start', () => {
    expect(getPaginationRange(1, 20)).toEqual([1, 2, 3, 4, 5, ELLIPSIS, 20])
    expect(getPaginationRange(2, 20)).toEqual([1, 2, 3, 4, 5, ELLIPSIS, 20])
  })

  it('shows a leading ellipsis when the current page is near the end', () => {
    expect(getPaginationRange(20, 20)).toEqual([
      1,
      ELLIPSIS,
      16,
      17,
      18,
      19,
      20,
    ])
    expect(getPaginationRange(19, 20)).toEqual([
      1,
      ELLIPSIS,
      16,
      17,
      18,
      19,
      20,
    ])
  })

  it('shows both ellipses when the current page is in the middle of a large range', () => {
    expect(getPaginationRange(10, 20)).toEqual([
      1,
      ELLIPSIS,
      9,
      10,
      11,
      ELLIPSIS,
      20,
    ])
  })

  it('respects a wider siblingCount', () => {
    expect(getPaginationRange(10, 20, 2)).toEqual([
      1,
      ELLIPSIS,
      8,
      9,
      10,
      11,
      12,
      ELLIPSIS,
      20,
    ])
  })
})
