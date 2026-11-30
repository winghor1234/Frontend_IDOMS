import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import {
  buildUserFormSchema,
  type UserFormValues,
  userFormDefaults,
} from '../user-form-schema'

/** Identity translator: the assertions read the i18n KEY each message came from. */
const t = ((key: string) => key) as unknown as TFunction

function values(overrides: Partial<UserFormValues> = {}): UserFormValues {
  return {
    ...userFormDefaults(),
    role_id: '3',
    ...overrides,
  }
}

function issuesOf(
  schema: ReturnType<typeof buildUserFormSchema>,
  v: UserFormValues
): string[] {
  const result = schema.safeParse(v)
  return result.success
    ? []
    : result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
}

describe('buildUserFormSchema — sign-in IDs', () => {
  const create = buildUserFormSchema('create', { t })

  it('needs a username or an email, and says so on the username field', () => {
    expect(issuesOf(create, values())).toEqual([
      'username: users.signIn.errors.usernameOrEmail',
    ])
    // Whitespace is not an ID.
    expect(issuesOf(create, values({ username: '  ', email: ' ' }))).toEqual([
      'username: users.signIn.errors.usernameOrEmail',
    ])
  })

  it('accepts a username alone, an email alone, or both', () => {
    expect(issuesOf(create, values({ username: 'noy.k' }))).toEqual([])
    expect(issuesOf(create, values({ email: 'noy@shop.la' }))).toEqual([])
    expect(
      issuesOf(create, values({ username: 'noy.k', email: 'noy@shop.la' }))
    ).toEqual([])
  })

  it('judges the username in its canonical form, as the server does', () => {
    // Capitals and surrounding spaces are normalized away, not rejected.
    expect(issuesOf(create, values({ username: '  Noy.K ' }))).toEqual([])
    for (const bad of ['no', 'noy@shop', '.noy', 'noy-', 'nöy']) {
      expect(issuesOf(create, values({ username: bad }))).toEqual([
        'username: users.signIn.errors.usernameFormat',
      ])
    }
  })

  it('rejects a malformed email', () => {
    expect(issuesOf(create, values({ email: 'noy@' }))).toEqual([
      'email: users.form.errEmailInvalid',
    ])
  })

  it('does not validate IDs the form shows read-only (an account not this admin’s)', () => {
    const readOnly = buildUserFormSchema('edit', {
      t,
      identityEditable: false,
    })
    expect(issuesOf(readOnly, values())).toEqual([])

    const managed = buildUserFormSchema('edit', { t, identityEditable: true })
    expect(issuesOf(managed, values())).toEqual([
      'username: users.signIn.errors.usernameOrEmail',
    ])
  })
})

describe('buildUserFormSchema — "Set a password now"', () => {
  const create = buildUserFormSchema('create', { t })
  const withPassword = { username: 'noy.k', credential: 'password' as const }

  it('requires a password and its confirmation', () => {
    expect(
      issuesOf(create, values({ ...withPassword, password: '', confirm: '' }))
    ).toEqual(
      expect.arrayContaining([
        'password: authShared.errors.tooShort',
        'confirm: authShared.errors.confirmRequired',
      ])
    )
  })

  it('holds the password to the tenant policy (a letter and a digit)', () => {
    expect(
      issuesOf(
        create,
        values({ ...withPassword, password: 'abcdefgh', confirm: 'abcdefgh' })
      )
    ).toEqual(['password: authShared.errors.letterAndDigit'])
  })

  it('requires the confirmation to match', () => {
    expect(
      issuesOf(
        create,
        values({ ...withPassword, password: 'Secret123', confirm: 'Secret124' })
      )
    ).toEqual(['confirm: authShared.errors.mismatch'])
  })

  it('passes a matching pair that meets the policy', () => {
    expect(
      issuesOf(
        create,
        values({ ...withPassword, password: 'Secret123', confirm: 'Secret123' })
      )
    ).toEqual([])
  })

  it('ignores the password fields for a setup link, and on edit', () => {
    expect(
      issuesOf(create, values({ username: 'noy.k', credential: 'invite' }))
    ).toEqual([])
    const edit = buildUserFormSchema('edit', { t, identityEditable: true })
    expect(issuesOf(edit, values(withPassword))).toEqual([])
  })
})
