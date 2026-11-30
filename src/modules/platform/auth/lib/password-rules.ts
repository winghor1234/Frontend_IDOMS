/**
 * Client mirror of the backend password policy (`auth.schema.ts`: 8–128 chars,
 * at least one letter and one digit). Keep the two in sync — a rule that only
 * exists here rejects passwords the API would accept, and a missing one hands
 * the user a bare 400 with no field to blame it on.
 */
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export type PasswordRuleId = 'length' | 'letter' | 'digit'

export const PASSWORD_RULES: ReadonlyArray<{
  id: PasswordRuleId
  test: (value: string) => boolean
}> = [
  {
    id: 'length',
    test: (v) =>
      v.length >= PASSWORD_MIN_LENGTH && v.length <= PASSWORD_MAX_LENGTH,
  },
  { id: 'letter', test: (v) => /[A-Za-z]/.test(v) },
  { id: 'digit', test: (v) => /\d/.test(v) },
]

export function meetsPasswordPolicy(value: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(value))
}

export type PasswordStrength = 'empty' | 'weak' | 'fair' | 'strong'

/**
 * Advisory only — never a submit gate. `weak` means "does not satisfy the
 * policy yet"; everything above it is accepted by the API, and the extra tiers
 * exist purely to nudge people past the bare minimum.
 */
export function passwordStrength(value: string): PasswordStrength {
  if (!value) return 'empty'
  if (!meetsPasswordPolicy(value)) return 'weak'
  const mixedCase = /[a-z]/.test(value) && /[A-Z]/.test(value)
  const symbol = /[^A-Za-z0-9]/.test(value)
  return value.length >= 12 && (mixedCase || symbol) ? 'strong' : 'fair'
}

/** Filled segments out of 3 for the strength meter. */
export const STRENGTH_STEPS: Record<PasswordStrength, number> = {
  empty: 0,
  weak: 1,
  fair: 2,
  strong: 3,
}
