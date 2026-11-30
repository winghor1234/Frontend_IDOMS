import {
  type StorageScope,
  secureStorage,
} from '@/core/security/secure-storage'

const ACCESS_TOKEN_KEY = 'bs_access_token'
const REFRESH_TOKEN_KEY = 'bs_refresh_token'

/**
 * Marks THIS TAB's session as tab-scoped ("Keep me signed in" was unticked).
 *
 * Deliberately a plain sessionStorage entry rather than an encrypted one: it is a mode flag,
 * not a secret, and it has to be readable before any SecureLS instance is built. It lives in
 * sessionStorage so it dies with the browser at exactly the moment the tokens beside it do.
 */
const SCOPE_KEY = 'bs_auth_scope'
const TAB_SCOPED = 'session'

function readScopeMark(): string | null {
  try {
    return typeof sessionStorage === 'undefined'
      ? null
      : sessionStorage.getItem(SCOPE_KEY)
  } catch {
    return null
  }
}

function writeScopeMark(scope: StorageScope): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    if (scope === 'session') sessionStorage.setItem(SCOPE_KEY, TAB_SCOPED)
    else sessionStorage.removeItem(SCOPE_KEY)
  } catch {
    // storage disabled — the session simply behaves as `local`, which is the safe default
  }
}

/**
 * Where this tab's session lives, and therefore where a token written now must go.
 *
 * This cannot be derived from "which store already holds the refresh token": a refresh can
 * rewrite BOTH tokens, and at sign-in neither exists yet, so the derivation would be
 * circular. Hence the explicit mark.
 *
 * The fallback below is a self-heal, not a guess: if the mark is missing but the session
 * store still holds a token, that IS the live session, and writing a refreshed token to
 * localStorage instead would leave a copy in the one place unticking was meant to keep clean.
 */
function activeScope(): StorageScope {
  if (readScopeMark() === TAB_SCOPED) return 'session'
  if (
    secureStorage.hasIn('session', REFRESH_TOKEN_KEY) ||
    secureStorage.hasIn('session', ACCESS_TOKEN_KEY)
  ) {
    return 'session'
  }
  return 'local'
}

export const tokenStorage = {
  getAccessToken: () => secureStorage.getString(ACCESS_TOKEN_KEY),
  // The single-token setters keep their signatures — the refresh path calls them and has no
  // opinion about scope — and follow whichever store this tab's session already lives in.
  setAccessToken: (token: string) =>
    secureStorage.setString(ACCESS_TOKEN_KEY, token, activeScope()),
  getRefreshToken: () => secureStorage.getString(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) =>
    secureStorage.setString(REFRESH_TOKEN_KEY, token, activeScope()),

  /**
   * Seat a freshly issued session, in the store the user's "Keep me signed in" choice asks
   * for. This is the ONLY place the scope is decided; everything after it follows.
   *
   * `setString` clears the opposite store per key, so switching a shared machine from
   * remembered to tab-scoped (or back) leaves nothing behind for the next person.
   */
  setTokens(
    tokens: { access: string; refresh?: string | null },
    options: { remember: boolean }
  ): void {
    const scope: StorageScope = options.remember ? 'local' : 'session'
    writeScopeMark(scope)
    secureStorage.setString(ACCESS_TOKEN_KEY, tokens.access, scope)
    if (tokens.refresh) {
      secureStorage.setString(REFRESH_TOKEN_KEY, tokens.refresh, scope)
    } else {
      // A sign-in response with no refresh token can't refresh anyway, but a copy the
      // PREVIOUS session left in the other store would still be readable — and on the next
      // reload would look like this session's. Clear it; leave this store's alone.
      secureStorage.removeIn(
        scope === 'local' ? 'session' : 'local',
        REFRESH_TOKEN_KEY
      )
    }
  },

  /**
   * Where this tab's session lives. `'session'` is the only thing that can honestly be
   * reported as "ends when you close this browser" — and only for THIS browser, which is why
   * the devices screen never infers it for anyone else's row.
   */
  getScope: (): StorageScope => activeScope(),

  clear: () => {
    // `remove` clears both stores, so a sign-out cannot leave a copy in the other one.
    secureStorage.remove(ACCESS_TOKEN_KEY)
    secureStorage.remove(REFRESH_TOKEN_KEY)
    writeScopeMark('local')
  },
}
