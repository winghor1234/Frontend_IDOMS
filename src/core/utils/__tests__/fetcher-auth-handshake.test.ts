import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/api/api-error'
import { resetEndSessionForTests } from '@/core/auth/end-session'
import { tokenStorage } from '@/core/auth/token'
import { fetcher, isAuthHandshakeUrl } from '@/core/utils/fetcher'

/**
 * Regression guard for the bug where signing in with a wrong password showed NOTHING.
 *
 * The fetcher treats a 401 as "your session expired" and hard-redirects to /login. That is
 * right for a protected endpoint and catastrophic for the login request itself: the throw
 * never happens, the form's error branch is dead code, and `location.assign` tears down
 * React before anything could render. These tests pin the exemption.
 */
describe('isAuthHandshakeUrl', () => {
  it.each([
    'http://localhost:8080/api/v1/auth/login',
    'http://localhost:8080/api/v1/auth/login/mfa',
    // Must be matched explicitly — it does NOT contain the substring "/auth/login".
    'http://localhost:8080/api/v1/auth/platform-login',
    'http://localhost:8080/api/v1/auth/platform-login/mfa',
    'http://localhost:8080/api/v1/auth/refresh',
    'http://localhost:8080/api/v1/auth/forgot-password',
    'http://localhost:8080/api/v1/auth/reset-password',
  ])('exempts %s', (url) => {
    expect(isAuthHandshakeUrl(url)).toBe(true)
  })

  it.each([
    'http://localhost:8080/api/v1/me',
    'http://localhost:8080/api/v1/auth/logout',
    'http://localhost:8080/api/v1/users',
  ])('does NOT exempt %s', (url) => {
    expect(isAuthHandshakeUrl(url)).toBe(false)
  })
})

describe('fetcher 401 handling', () => {
  const assign = vi.fn()

  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...window.location,
        assign,
        pathname: '/login',
        search: '',
        hash: '',
      },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    assign.mockClear()
  })

  it('throws the backend detail on a login 401 instead of redirecting', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              detail: 'Invalid username/email or password',
              code: 'unauthorized',
            }),
            { status: 401, headers: { 'content-type': 'application/json' } }
          )
      )
    )

    const promise = fetcher.post('http://localhost:8080/api/v1/auth/login', {
      identifier: 'owner.demo',
      password: 'wrong',
    })

    await expect(promise).rejects.toBeInstanceOf(ApiError)
    // `status` + `detail` are what the login form maps on. (`code` stays undefined here:
    // getErrorMessageAndCode reads `data.error.code`, not this backend's top-level `code`.)
    await expect(promise).rejects.toMatchObject({
      status: 401,
      detail: 'Invalid username/email or password',
    })
    // The whole point: the user stays on the form and can retype.
    expect(assign).not.toHaveBeenCalled()
  })

  /**
   * Regression guard for the re-login reload loop.
   *
   * The old code fell out of `if (retryRes.ok)` straight into `assign('/login')` WITHOUT
   * clearing tokens, so `_guest.beforeLoad` saw a (valid!) token and bounced back to
   * /dashboard, which 401'd again — a cycle of full document loads that only broke once
   * the token died on its own, ~5-10 seconds later.
   */
  describe('protected-endpoint 401', () => {
    beforeEach(() => {
      resetEndSessionForTests()
      tokenStorage.setAccessToken('stale-access')
      tokenStorage.setRefreshToken('refresh-token')
    })

    afterEach(() => {
      tokenStorage.clear()
    })

    function refreshThen(retry: Response) {
      let call = 0
      return vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/auth/refresh')) {
          return new Response(
            JSON.stringify({ access_token: 'fresh-access' }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            }
          )
        }
        call += 1
        // First hit is the original request, second is the post-refresh retry.
        return call === 1
          ? new Response(JSON.stringify({ code: 'unauthorized' }), {
              status: 401,
              headers: { 'content-type': 'application/json' },
            })
          : retry.clone()
      })
    }

    it('does NOT sign out when the refresh worked and the retry is a 403', async () => {
      vi.stubGlobal(
        'fetch',
        refreshThen(
          new Response(
            JSON.stringify({ detail: 'Not allowed', code: 'forbidden' }),
            { status: 403, headers: { 'content-type': 'application/json' } }
          )
        )
      )

      await expect(
        fetcher.get('http://localhost:8080/api/v1/users')
      ).rejects.toMatchObject({ status: 403, code: 'forbidden' })

      // The session is alive — the SERVER rejected this request, not this session.
      expect(assign).not.toHaveBeenCalled()
      expect(tokenStorage.getAccessToken()).toBe('fresh-access')
    })

    /**
     * A successful refresh is PROOF the session is alive (the server just validated the
     * refresh token). Getting a 401 again on the retry means the server is rejecting this
     * specific request for some other reason — same as the 403 case above, just a
     * different status. Signing out here used to bounce a live session to /login, which
     * `_guest` bounced straight back to /dashboard, which 401'd again: a reload loop that
     * only broke once the (still-valid!) token happened to die on its own.
     */
    it('does NOT sign out when the refresh worked and the retry is ALSO a 401', async () => {
      vi.stubGlobal(
        'fetch',
        refreshThen(
          new Response(JSON.stringify({ code: 'unauthorized' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          })
        )
      )

      await expect(
        fetcher.get('http://localhost:8080/api/v1/users')
      ).rejects.toMatchObject({ status: 401, code: 'unauthorized' })

      expect(assign).not.toHaveBeenCalled()
      // Untouched — the refresh minted this token and nothing here proved it invalid.
      expect(tokenStorage.getAccessToken()).toBe('fresh-access')
    })

    /** A genuinely dead session: the refresh call itself comes back 401, not just the retry. */
    function refreshDead() {
      return vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/auth/refresh')) {
          return new Response(JSON.stringify({ code: 'unauthorized' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          })
        }
        return new Response(JSON.stringify({ code: 'unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        })
      })
    }

    it('signs out and CLEARS the token when the refresh itself is dead', async () => {
      vi.stubGlobal('fetch', refreshDead())

      await expect(
        fetcher.get('http://localhost:8080/api/v1/users')
      ).rejects.toMatchObject({ status: 401, code: 'session_ended' })

      expect(assign).toHaveBeenCalledTimes(1)
      // The load-bearing assertion: with a token still in storage, `_guest.beforeLoad`
      // would redirect /login back to /dashboard and the loop would restart.
      expect(tokenStorage.getAccessToken()).toBeNull()
      expect(tokenStorage.getRefreshToken()).toBeNull()
    })

    it('navigates ONCE for concurrent 401s on a genuinely dead session', async () => {
      vi.stubGlobal('fetch', refreshDead())

      // A dashboard fires many queries at once; every one of them used to issue its own
      // `location.assign`, which is what made a single dead session look like a loop.
      await Promise.allSettled([
        fetcher.get('http://localhost:8080/api/v1/users'),
        fetcher.get('http://localhost:8080/api/v1/roles'),
        fetcher.get('http://localhost:8080/api/v1/me'),
      ])

      expect(assign).toHaveBeenCalledTimes(1)
    })
  })

  it('still throws (not returns undefined) for a 429 on login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              detail: 'Too many requests — slow down.',
              code: 'too_many_requests',
            }),
            { status: 429, headers: { 'content-type': 'application/json' } }
          )
      )
    )

    await expect(
      fetcher.post('http://localhost:8080/api/v1/auth/login', {})
    ).rejects.toMatchObject({ status: 429 })
    expect(assign).not.toHaveBeenCalled()
  })
})
