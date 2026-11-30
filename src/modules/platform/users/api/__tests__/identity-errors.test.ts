import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import { ApiError, type ApiErrorMeta } from '@/core/api/api-error'

import {
  credentialsRefusalOf,
  identityConflictMessage,
  identityConflictOf,
  setPasswordErrorMessage,
  signInValidationIssues,
} from '../identity-errors'

const t = ((key: string) => key) as unknown as TFunction

const apiError = (status: number, code?: string, meta?: ApiErrorMeta) =>
  new ApiError(
    'server says no',
    status,
    'server says no',
    code,
    undefined,
    meta
  )

describe('identityConflictOf', () => {
  it('reads which field clashed, why, and the free alternative', () => {
    expect(
      identityConflictOf(
        apiError(409, 'identity_conflict', {
          field: 'username',
          reason: 'taken',
          suggestion: 'noy.k2',
        })
      )
    ).toEqual({ field: 'username', reason: 'taken', suggestion: 'noy.k2' })
  })

  it('is null for any other error, including a different 409', () => {
    expect(identityConflictOf(apiError(409, 'conflict'))).toBeNull()
    expect(identityConflictOf(new Error('network'))).toBeNull()
  })

  it('says it by reason and field, in the viewer’s language', () => {
    const message = (meta: ApiErrorMeta) => {
      const conflict = identityConflictOf(
        apiError(409, 'identity_conflict', meta)
      )
      if (!conflict) throw new Error('expected an identity conflict')
      return identityConflictMessage(t, conflict)
    }
    expect(message({ field: 'email', reason: 'account_exists' })).toBe(
      'users.signIn.errors.accountExists'
    )
    expect(message({ field: 'username', reason: 'username_mismatch' })).toBe(
      'users.signIn.errors.usernameMismatch'
    )
    expect(message({ field: 'email', reason: 'taken' })).toBe(
      'users.signIn.errors.emailTaken'
    )
    expect(message({ field: 'username', reason: 'taken' })).toBe(
      'users.signIn.errors.usernameTaken'
    )
  })
})

describe('credentialsRefusalOf', () => {
  it('reads the managed-account reason, and keeps an unknown one generic', () => {
    expect(
      credentialsRefusalOf(
        apiError(403, 'credentials_not_managed', { reason: 'other_org' })
      )
    ).toBe('other_org')
    expect(
      credentialsRefusalOf(
        apiError(403, 'credentials_not_managed', { reason: 'something_new' })
      )
    ).toBe('unknown')
    expect(credentialsRefusalOf(apiError(403, 'forbidden'))).toBeNull()
  })
})

describe('setPasswordErrorMessage', () => {
  it('explains a refusal by its reason', () => {
    expect(
      setPasswordErrorMessage(
        t,
        apiError(403, 'credentials_not_managed', { reason: 'owner' })
      )
    ).toBe('users.signIn.refusal.owner')
  })

  it('points a pending invitee at the invite (the server answers a plain 400)', () => {
    expect(setPasswordErrorMessage(t, apiError(400, 'bad_request'))).toBe(
      'users.signIn.errors.pending'
    )
  })

  it('keeps the server’s message for anything else', () => {
    expect(setPasswordErrorMessage(t, apiError(429, 'rate_limited'))).toBe(
      'server says no'
    )
  })
})

describe('signInValidationIssues', () => {
  it('maps 422 issues on the sign-in fields and ignores the rest', () => {
    const error = new ApiError(
      'invalid',
      422,
      'invalid',
      'validation_error',
      undefined,
      undefined,
      [
        {
          loc: ['body', 'username'],
          msg: 'That username is reserved',
          type: '',
        },
        { loc: ['body', 'role_id'], msg: 'Required', type: '' },
      ]
    )
    expect(signInValidationIssues(error)).toEqual([
      { field: 'username', message: 'That username is reserved' },
    ])
    expect(signInValidationIssues(apiError(409, 'identity_conflict'))).toEqual(
      []
    )
  })
})
