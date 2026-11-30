import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/app/config/env', () => ({
  env: { apiBaseUrl: 'http://api.test' },
}))
vi.mock('@/core/auth/token', () => ({
  tokenStorage: { getAccessToken: () => 'access-1' },
}))

import { ApiError } from '@/core/api/api-error'
import { newPasswordRejection } from '@/modules/platform/auth/lib/login-error'
import {
  postSensitive,
  putSensitive,
} from '@/modules/platform/me/api/me-request'

function reply(status: number, body: unknown) {
  return vi.fn(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      })
  )
}

afterEach(() => vi.unstubAllGlobals())

describe('me-request — password-verified writes', () => {
  it('putSensitive sends a PUT with the bearer token and JSON body', async () => {
    const fetchMock = reply(200, { id: '7', username: 'noy' })
    vi.stubGlobal('fetch', fetchMock)

    const user = await putSensitive<{ username: string }>('/me/username', {
      username: 'noy',
      current_password: 'x',
    })

    expect(user.username).toBe('noy')
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('http://api.test/api/v1/me/username')
    expect(init.method).toBe('PUT')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer access-1' })
    expect(JSON.parse(init.body as string)).toEqual({
      username: 'noy',
      current_password: 'x',
    })
  })

  it('surfaces a wrong current password as a plain 401 — no refresh, no sign-out', async () => {
    vi.stubGlobal(
      'fetch',
      reply(401, {
        detail: 'Current password is incorrect',
        code: 'unauthorized',
      })
    )

    const error = await postSensitive('/me/email/remove', {
      current_password: 'typo',
    }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 401,
      detail: 'Current password is incorrect',
    })
  })

  it('keeps the `meta` of a 409 identity_conflict for the form to read', async () => {
    vi.stubGlobal(
      'fetch',
      reply(409, {
        detail: 'That username is already taken',
        code: 'identity_conflict',
        meta: { field: 'username', reason: 'taken', suggestion: 'noy2' },
      })
    )

    const error = await putSensitive('/me/username', {}).catch(
      (e: unknown) => e
    )

    expect(error).toMatchObject({
      status: 409,
      code: 'identity_conflict',
      meta: { field: 'username', reason: 'taken', suggestion: 'noy2' },
    })
  })

  it("keeps a 422's reason for /me/change-password — the forms pin it under New password", async () => {
    const reason = 'Password must include at least one letter and one digit'
    // The backend's ValidationError body, as its errorHandler sends it.
    vi.stubGlobal(
      'fetch',
      reply(422, {
        detail: [
          { loc: ['body', 'new_password'], msg: reason, type: 'custom' },
        ],
        code: 'validation_error',
      })
    )

    const error = await postSensitive('/me/change-password', {
      current_password: 'Given123',
      new_password: '12345678',
    }).catch((e: unknown) => e)

    expect(newPasswordRejection(error)).toBe(reason)
  })
})
