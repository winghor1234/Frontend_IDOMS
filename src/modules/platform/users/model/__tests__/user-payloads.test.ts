import { describe, expect, it } from 'vitest'

import { type UserFormValues, userFormDefaults } from '../user-form-schema'
import { buildInvitePayload, identityChanges } from '../user-payloads'
import { makeMember } from './member-fixture'

function values(overrides: Partial<UserFormValues> = {}): UserFormValues {
  return {
    ...userFormDefaults(),
    role_id: '3',
    ...overrides,
  }
}

describe('buildInvitePayload', () => {
  it('sends a blank email as null and the username in canonical form', () => {
    expect(
      buildInvitePayload(values({ username: '  Noy.K ', email: '  ' }))
    ).toMatchObject({ username: 'noy.k', email: null, credential: 'invite' })
    expect(
      buildInvitePayload(values({ email: ' noy@shop.la ' }))
    ).toMatchObject({ username: null, email: 'noy@shop.la' })
  })

  it('asks to email the setup link only when there is an address to send it to', () => {
    expect(
      buildInvitePayload(values({ username: 'noy.k' }))
    ).not.toHaveProperty('send_email')
    expect(
      buildInvitePayload(values({ email: 'noy@shop.la', send_email: false }))
    ).toMatchObject({ credential: 'invite', send_email: false })
  })

  it('carries the password and the first-sign-in flag for "Set a password now" — never the confirmation or send_email', () => {
    const payload = buildInvitePayload(
      values({
        username: 'noy.k',
        email: 'noy@shop.la',
        credential: 'password',
        password: 'Secret123',
        confirm: 'Secret123',
        must_change_password: false,
      })
    )
    expect(payload).toMatchObject({
      credential: 'password',
      password: 'Secret123',
      must_change_password: false,
    })
    expect(payload).not.toHaveProperty('send_email')
    expect(payload).not.toHaveProperty('confirm')
  })
})

describe('identityChanges', () => {
  it('sends nothing for an account this admin does not manage', () => {
    expect(
      identityChanges(makeMember({ can_manage_credentials: false }), {
        username: 'someone.else',
        email: '',
      })
    ).toEqual({})
  })

  it('sends only what changed, compared in canonical form', () => {
    const member = makeMember()
    expect(
      identityChanges(member, { username: 'Noy.K', email: 'NOY@shop.la' })
    ).toEqual({})
    expect(
      identityChanges(member, { username: 'noy.x', email: 'noy@shop.la' })
    ).toEqual({ username: 'noy.x' })
  })

  it('clears an emptied ID with null, and adds a first one', () => {
    expect(
      identityChanges(makeMember(), { username: 'noy.k', email: ' ' })
    ).toEqual({ email: null })
    expect(
      identityChanges(makeMember({ username: null }), {
        username: 'noy.k',
        email: 'noy@shop.la',
      })
    ).toEqual({ username: 'noy.k' })
  })
})
