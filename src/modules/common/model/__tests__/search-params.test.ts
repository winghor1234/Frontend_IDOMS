import { describe, expect, it } from 'vitest'
import {
  oneOf,
  searchDate,
  searchFlag,
  searchId,
  searchPage,
  searchText,
} from '../search-params'

describe('search params', () => {
  it('oneOf keeps only listed values', () => {
    expect(oneOf(['a', 'b'] as const, 'b')).toBe('b')
    expect(oneOf(['a', 'b'] as const, 'c')).toBeUndefined()
    expect(oneOf([0, 1] as const, 1)).toBe(1)
  })
  it('searchText drops blanks but keeps a typed trailing space', () => {
    expect(searchText('  ')).toBeUndefined()
    expect(searchText('ab ')).toBe('ab ')
    expect(searchText('x'.repeat(200))).toHaveLength(120)
    expect(searchText(3)).toBeUndefined()
  })
  it('searchPage accepts positive integers only', () => {
    expect(searchPage('3')).toBe(3)
    expect(searchPage(0)).toBeUndefined()
    expect(searchPage('1.5')).toBeUndefined()
    expect(searchPage(undefined)).toBeUndefined()
  })
  it('searchFlag, searchDate, searchId', () => {
    expect(searchFlag('true')).toBe(true)
    expect(searchFlag(true)).toBe(true)
    expect(searchFlag('false')).toBeUndefined()
    expect(searchDate('2026-12-10')).toBe('2026-12-10')
    expect(searchDate('10/12/2026')).toBeUndefined()
    expect(searchId(12)).toBe('12')
    expect(searchId('1a')).toBeUndefined()
  })
})
