// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * Where a session's tokens live, and — just as importantly — where they DON'T.
 *
 * "Keep me signed in" unticked means the session must not outlive the browser, and the way
 * that is achieved is sessionStorage. The failure mode this file exists to prevent is a copy
 * left behind in localStorage: the next person at a shared machine reloads and is signed
 * straight back in as whoever used it last. Every "and the other store is empty" assertion
 * below is guarding exactly that.
 */

/** A real, working in-memory Storage — the routing between two stores is what's under test. */
function makeStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
  } as Storage
}

function keysOf(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '')
    .filter(Boolean)
    .sort()
}

/**
 * Stands in for secure-ls, honouring the one thing that matters here: the `storage` option.
 * `get` answers `''` for a missing key, exactly as the real library does — which is the
 * behaviour a `??` chain would silently fall through on, so the read path has to normalise
 * it rather than treat it as a value.
 */
function mockSecureLs() {
  vi.doMock('secure-ls', () => ({
    default: class SecureLSMock {
      storage: Storage
      constructor(config?: { storage?: Storage }) {
        this.storage = config?.storage ?? globalThis.localStorage
      }
      get(key: string) {
        return this.storage.getItem(key) ?? ''
      }
      set(key: string, value: string) {
        this.storage.setItem(key, value)
      }
      remove(key: string) {
        this.storage.removeItem(key)
      }
    },
  }))
}

const REAL_LOCAL = globalThis.localStorage
const REAL_SESSION = globalThis.sessionStorage

/**
 * Put the environment back. These tests install fake storages on `globalThis`, and vitest
 * reuses one jsdom environment across the files a worker runs — so a fake left behind here
 * does not stay here. It silently breaks unrelated suites that just expect `localStorage` to
 * work, in whichever files happen to run next.
 */
afterEach(() => {
  globalThis.localStorage = REAL_LOCAL
  globalThis.sessionStorage = REAL_SESSION
  vi.doUnmock('secure-ls')
  vi.resetModules()
})

async function setup() {
  vi.resetModules()
  const local = makeStorage()
  const session = makeStorage()
  globalThis.localStorage = local
  globalThis.sessionStorage = session
  mockSecureLs()
  const { tokenStorage } = await import('@/core/auth/token')
  return { tokenStorage, local, session }
}

describe('tokenStorage — which store holds the session', () => {
  it('seats a remembered sign-in in localStorage and leaves sessionStorage empty', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens({ access: 'a1', refresh: 'r1' }, { remember: true })

    expect(tokenStorage.getAccessToken()).toBe('a1')
    expect(tokenStorage.getRefreshToken()).toBe('r1')
    expect(tokenStorage.getScope()).toBe('local')
    expect(keysOf(local).length).toBeGreaterThan(0)
    expect(keysOf(session)).toEqual([])
  })

  it('seats an unticked sign-in in sessionStorage and leaves localStorage empty', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens({ access: 'a1', refresh: 'r1' }, { remember: false })

    expect(tokenStorage.getAccessToken()).toBe('a1')
    expect(tokenStorage.getRefreshToken()).toBe('r1')
    expect(tokenStorage.getScope()).toBe('session')
    expect(keysOf(local)).toEqual([])
    expect(keysOf(session).length).toBeGreaterThan(0)
  })

  /**
   * The shared-desk case, and the reason "the two stores must never both hold a session" is a
   * hard rule rather than tidiness. Yesterday's remembered token has to be destroyed by
   * today's unticked sign-in, not merely skipped over.
   */
  it('discards a remembered session when the next sign-in is unticked', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens(
      { access: 'yesterday', refresh: 'yesterday-r' },
      { remember: true }
    )
    tokenStorage.setTokens(
      { access: 'today', refresh: 'today-r' },
      { remember: false }
    )

    expect(keysOf(local)).toEqual([])
    expect(tokenStorage.getAccessToken()).toBe('today')
    expect(keysOf(session).length).toBeGreaterThan(0)
  })

  it('discards a tab-scoped session when the next sign-in is ticked', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens(
      { access: 'tab', refresh: 'tab-r' },
      { remember: false }
    )
    tokenStorage.setTokens(
      { access: 'kept', refresh: 'kept-r' },
      { remember: true }
    )

    expect(keysOf(session)).toEqual([])
    expect(tokenStorage.getAccessToken()).toBe('kept')
    expect(tokenStorage.getScope()).toBe('local')
    expect(keysOf(local).length).toBeGreaterThan(0)
  })

  /**
   * The deploy-day guarantee: someone signed in right now has tokens sitting in localStorage
   * and no scope marker anywhere. They must stay signed in, with nothing to migrate.
   */
  it('still reads a pre-existing localStorage-only session, with no marker and no migration', async () => {
    const { tokenStorage, local, session } = await setup()

    // Capture the real key names, then rebuild the "old" state by hand: tokens in
    // localStorage, sessionStorage completely untouched — exactly a pre-feature browser.
    tokenStorage.setTokens({ access: 'a', refresh: 'r' }, { remember: true })
    const [k1, k2] = keysOf(local)
    local.clear()
    session.clear()
    local.setItem(k1, 'legacy-access')
    local.setItem(k2, 'legacy-refresh')

    expect(keysOf(session)).toEqual([])
    expect(tokenStorage.getScope()).toBe('local')
    expect(
      [tokenStorage.getAccessToken(), tokenStorage.getRefreshToken()].sort()
    ).toEqual(['legacy-access', 'legacy-refresh'])
  })

  /**
   * The refresh path calls the single-token setters and has no opinion about scope. With a
   * rotating refresh token it rewrites that too. Either one landing in localStorage would put half
   * a tab-scoped session in the store that survives the browser closing.
   */
  it('keeps the refresh path inside the tab-scoped store', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens({ access: 'a1', refresh: 'r1' }, { remember: false })
    tokenStorage.setAccessToken('a2')
    tokenStorage.setRefreshToken('r2')

    expect(keysOf(local)).toEqual([])
    expect(tokenStorage.getAccessToken()).toBe('a2')
    expect(tokenStorage.getRefreshToken()).toBe('r2')
    expect(keysOf(session).length).toBeGreaterThan(0)
  })

  it('clears both stores on sign-out, and forgets the scope', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens({ access: 'a1', refresh: 'r1' }, { remember: false })
    tokenStorage.clear()

    expect(keysOf(local)).toEqual([])
    expect(keysOf(session)).toEqual([])
    expect(tokenStorage.getAccessToken()).toBeNull()
    expect(tokenStorage.getRefreshToken()).toBeNull()
    expect(tokenStorage.getScope()).toBe('local')
  })

  /**
   * `''` is what secure-ls answers for a key it does not hold, and it is truthy enough to
   * survive a `??` chain. A session store that holds an empty string must not shadow a real
   * token sitting in localStorage.
   */
  it('falls through an empty string in the session store to the local one', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens(
      { access: 'real', refresh: 'real-r' },
      { remember: true }
    )
    for (const key of keysOf(local)) session.setItem(key, '')

    expect(tokenStorage.getAccessToken()).toBe('real')
    expect(tokenStorage.getRefreshToken()).toBe('real-r')
  })

  /**
   * The marker is an optimisation for deciding where to WRITE, not the source of truth about
   * where the session is. If it goes missing, the tokens themselves still answer the question
   * — and answering it wrong would strand a copy in localStorage.
   */
  it('self-heals to the session store when the marker is gone but tokens remain', async () => {
    const { tokenStorage, local, session } = await setup()

    tokenStorage.setTokens({ access: 'a1', refresh: 'r1' }, { remember: false })
    session.removeItem('bs_auth_scope')

    expect(tokenStorage.getScope()).toBe('session')
    tokenStorage.setAccessToken('a2')
    expect(keysOf(local)).toEqual([])
  })
})
