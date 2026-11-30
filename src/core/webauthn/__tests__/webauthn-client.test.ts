import { afterEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  post: vi.fn(async () => ({ challenge: 'c' })),
}))

vi.mock('@/core/api/api-client', () => ({ apiClient: { post: h.post } }))
vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(async () => ({ id: 'assertion' })),
  startRegistration: vi.fn(),
  WebAuthnError: class extends Error {},
}))

import { endpoints } from '@/core/api/endpoints'
import { startBiometricLogin } from '@/core/webauthn/webauthn-client'

afterEach(() => h.post.mockClear())

describe('startBiometricLogin — the passkey hint', () => {
  it('names the account by whatever was typed — a username works like an email', async () => {
    await startBiometricLogin('noy.k')
    expect(h.post).toHaveBeenCalledWith(endpoints.auth.webauthn.loginOptions, {
      identifier: 'noy.k',
    })
  })

  // `{ identifier: '' }` fails the server's min(1); `{}` is the discoverable-passkey tap.
  it.each([undefined, ''])(
    'sends {} — never an empty identifier — for %j',
    async (hint) => {
      await startBiometricLogin(hint)
      expect(h.post).toHaveBeenCalledWith(
        endpoints.auth.webauthn.loginOptions,
        {}
      )
    }
  )
})
