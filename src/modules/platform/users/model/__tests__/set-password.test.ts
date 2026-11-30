import { describe, expect, it } from 'vitest'

import { generatePassword } from '../generate-password'
import { setPasswordDefaults, setPasswordSchema } from '../set-password-schema'

describe('generatePassword', () => {
  it('makes 12 readable characters that always meet the tenant policy', () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword()
      expect(password).toHaveLength(12)
      expect(password).toMatch(/[A-Z]/)
      expect(password).toMatch(/[a-z]/)
      expect(password).toMatch(/\d/)
      // Nothing an admin could misread when passing it on by hand.
      expect(password).not.toMatch(/[0O1lI]/)
      expect(
        setPasswordSchema.safeParse({
          ...setPasswordDefaults,
          password,
          confirm: password,
        }).success
      ).toBe(true)
    }
  })
})

describe('setPasswordSchema', () => {
  it('asks the person to change it at next sign-in by default', () => {
    expect(setPasswordDefaults.must_change_password).toBe(true)
  })

  it('reports a mismatch on the confirmation field', () => {
    const result = setPasswordSchema.safeParse({
      password: 'Secret123',
      confirm: 'Secret321',
      must_change_password: true,
    })
    expect(result.success).toBe(false)
    expect(
      result.error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
    ).toEqual(['confirm: authShared.errors.mismatch'])
  })
})
