import { describe, expect, it } from 'vitest'
import { approverText } from '../preview.rules'

describe('approverText', () => {
  it('shows two names then the rest as +N', () => {
    expect(approverText([])).toBe('—')
    expect(approverText(['A'])).toBe('A')
    expect(approverText(['A', 'B'])).toBe('A, B')
    expect(approverText(['A', 'B', 'C', 'D'])).toBe('A, B +2')
  })
})
