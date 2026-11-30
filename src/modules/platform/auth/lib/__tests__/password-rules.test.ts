import { describe, expect, it } from 'vitest'

import {
  meetsPasswordPolicy,
  passwordStrength,
} from '@/modules/platform/auth/lib/password-rules'

describe('meetsPasswordPolicy', () => {
  it.each([
    ['Password123', true],
    ['pass123', false], // 7 chars
    ['passwordonly', false], // no digit
    ['12345678', false], // no letter
    ['abcd1234', true],
    [`${'a'.repeat(127)}1`, true], // exactly 128
    [`${'a'.repeat(128)}1`, false], // 129
  ])('%s → %s', (value, expected) => {
    expect(meetsPasswordPolicy(value)).toBe(expected)
  })
})

describe('passwordStrength', () => {
  it('is empty for an untouched field', () => {
    expect(passwordStrength('')).toBe('empty')
  })

  it('is weak while the policy is unmet', () => {
    expect(passwordStrength('abc')).toBe('weak')
    expect(passwordStrength('passwordonly')).toBe('weak')
  })

  it('is fair once the policy passes without extra variety', () => {
    expect(passwordStrength('abcd1234')).toBe('fair')
    expect(passwordStrength('abcdefghijk1')).toBe('fair') // long but single-case, no symbol
  })

  it('is strong at 12+ chars with mixed case or a symbol', () => {
    expect(passwordStrength('Abcdefghijk1')).toBe('strong')
    expect(passwordStrength('abcdefghij1!')).toBe('strong')
  })
})
