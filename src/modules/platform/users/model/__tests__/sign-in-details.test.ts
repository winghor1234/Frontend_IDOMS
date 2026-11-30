import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import type { InviteIssuedResponse, PlatformUser } from '../../api/types'
import {
  signInDetailsText,
  signInUrlFor,
  toIssuedMember,
} from '../sign-in-details'

/** Renders `key=value` so each line says which key it came from and what it carries. */
const t = ((key: string, opts?: { value?: string }) =>
  opts?.value ? `${key}=${opts.value}` : key) as unknown as TFunction

const user: PlatformUser = {
  id: '42',
  email: null,
  username: 'noy.k',
  name: 'Noy',
  phone: null,
  avatar_url: null,
  status: 'ACTIVE',
  email_verified_at: null,
  last_login_at: null,
  mfa_enabled: false,
  must_change_password: true,
  created_at: '2026-09-24T00:00:00.000Z',
}

const withPassword: InviteIssuedResponse = {
  user,
  member_id: '7',
  credential: 'password',
  invite_token: null,
  invite_url: null,
  invitation_expires_at: null,
  invite_emailed: false,
}

const withLink: InviteIssuedResponse = {
  user: { ...user, email: 'noy@shop.la', must_change_password: false },
  member_id: '7',
  credential: 'invite',
  invite_token: 'tok',
  invite_url: 'https://app.example.org/accept-invite?token=tok',
  invitation_expires_at: '2026-10-01T00:00:00.000Z',
  invite_emailed: true,
}

describe('toIssuedMember', () => {
  it('keeps the typed password only for "Set a password now" — the server never echoes it', () => {
    expect(toIssuedMember(withPassword, 'Secret123')).toMatchObject({
      label: 'Noy',
      username: 'noy.k',
      email: null,
      password: 'Secret123',
      mustChangePassword: true,
      inviteUrl: null,
    })
    expect(toIssuedMember(withLink, 'leftover')).toMatchObject({
      password: null,
      mustChangePassword: false,
      inviteUrl: withLink.invite_url,
      emailed: true,
    })
  })
})

describe('signInDetailsText', () => {
  it('puts one fact per line: name, IDs, password, where to sign in, and the change note', () => {
    const text = signInDetailsText(
      t,
      toIssuedMember(withPassword, 'Secret123'),
      'https://app.example.org/login'
    )
    expect(text.split('\n')).toEqual([
      'Noy',
      'users.signIn.details.username=noy.k',
      'users.signIn.details.password=Secret123',
      'users.signIn.details.signInAt=https://app.example.org/login',
      'users.signIn.details.changeNote',
    ])
  })

  it('carries the setup link instead of a password for an invite', () => {
    const text = signInDetailsText(
      t,
      toIssuedMember(withLink, ''),
      'https://app.example.org/login'
    )
    expect(text.split('\n')).toEqual([
      'Noy',
      'users.signIn.details.username=noy.k',
      'users.signIn.details.email=noy@shop.la',
      `users.signIn.details.setupLink=${withLink.invite_url}`,
      'users.signIn.details.signInAt=https://app.example.org/login',
    ])
  })
})

describe('signInUrlFor', () => {
  it('uses the server-built invite link’s origin when there is one', () => {
    expect(signInUrlFor(withLink.invite_url, 'http://localhost:3100')).toBe(
      'https://app.example.org/login'
    )
  })

  it('falls back to this tab’s origin', () => {
    expect(signInUrlFor(null, 'http://localhost:3100')).toBe(
      'http://localhost:3100/login'
    )
  })
})
