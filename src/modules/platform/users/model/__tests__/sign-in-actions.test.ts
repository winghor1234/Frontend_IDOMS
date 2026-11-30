import { describe, expect, it } from 'vitest'

import { signInActions } from '../sign-in-actions'
import { makeMember } from './member-fixture'

describe('signInActions', () => {
  it('offers every password action for an accepted member this admin manages', () => {
    expect(signInActions(makeMember(), false)).toEqual({
      copyEmail: true,
      copyUsername: true,
      copyInviteLink: false,
      resendInvite: false,
      passwordReset: 'email',
      setPassword: true,
      resetMfa: false,
    })
  })

  it('turns the reset into "Copy reset link" for someone with no email, and drops Copy email', () => {
    expect(signInActions(makeMember({ email: null }), false)).toMatchObject({
      copyEmail: false,
      copyUsername: true,
      passwordReset: 'link',
      setPassword: true,
    })
  })

  it('drops Copy username for an email-only account', () => {
    expect(
      signInActions(makeMember({ username: null }), false).copyUsername
    ).toBe(false)
  })

  it('hides reset, set password and 2FA reset for an account this admin does not manage', () => {
    expect(
      signInActions(
        makeMember({ can_manage_credentials: false, mfa_enabled: true }),
        false
      )
    ).toMatchObject({
      passwordReset: null,
      setPassword: false,
      resetMfa: false,
    })
  })

  it('hides them on your own row too — that is My Account', () => {
    expect(
      signInActions(makeMember({ mfa_enabled: true }), true)
    ).toMatchObject({
      passwordReset: null,
      setPassword: false,
      resetMfa: false,
    })
  })

  it('offers 2FA reset for a managed member only while 2FA is on', () => {
    expect(
      signInActions(makeMember({ mfa_enabled: true }), false).resetMfa
    ).toBe(true)
    expect(signInActions(makeMember(), false).resetMfa).toBe(false)
  })

  it('offers invite actions instead of password ones until the invite is accepted — resend only with an email', () => {
    const pending = makeMember({ accepted_at: null })
    expect(signInActions(pending, false)).toMatchObject({
      copyInviteLink: true,
      resendInvite: true,
      passwordReset: null,
      setPassword: false,
    })
    expect(signInActions({ ...pending, email: null }, false)).toMatchObject({
      copyInviteLink: true,
      resendInvite: false,
    })
  })
})
