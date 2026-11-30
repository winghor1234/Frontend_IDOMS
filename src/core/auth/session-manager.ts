import { env } from '@/app/config/env'
import { authStore } from '@/core/auth/auth-store'
import { tokenStorage } from '@/core/auth/token'
import { clientHeaders } from '@/core/utils/client-info'

type RefreshResponse = { readonly access_token?: string }

/**
 * Why the session ended, so the sign-in bounce can say something true.
 * `revoked` = someone pressed "Sign out" for this device in Active sessions (or changed
 * the password); `expired` = it simply timed out. The server tells them apart with the
 * `session_revoked` error code — refreshing cannot rescue either, but the difference is
 * the whole reason the user is looking at a login screen.
 */
export type SignOutReason = 'revoked' | 'expired'

/**
 * The three, and only three, things a refresh attempt can conclude:
 *
 *  - `ok`      the server minted a fresh access token — the session is alive.
 *  - `dead`    the server (or the absence of a refresh token) proved the session is over.
 *              This is the ONLY outcome allowed to clear tokens / log the user out.
 *  - `transient` we couldn't tell — the request never reached the server, or the server
 *              itself is briefly unavailable (429/5xx). This must never be treated as
 *              proof of anything; the caller should surface "try again", not sign out.
 *
 * Collapsing these three into a bare `string | null` (the old shape) is the root cause this
 * type exists to fix: a `tsx watch` restart and a genuinely revoked session both used to
 * look identical by the time they reached `refreshAccessToken`.
 */
export type RefreshOutcome =
  | { kind: 'ok'; token: string }
  | { kind: 'dead'; reason: SignOutReason }
  | { kind: 'transient' }

let lastReason: SignOutReason = 'expired'

async function reasonFromResponse(res: Response): Promise<SignOutReason> {
  try {
    const body = (await res.json()) as { code?: string }
    return body?.code === 'session_revoked' ? 'revoked' : 'expired'
  } catch {
    return 'expired'
  }
}

type RefreshQueueItem = {
  readonly resolve: (outcome: RefreshOutcome) => void
}

let isRefreshing = false
let pendingRefreshQueue: RefreshQueueItem[] = []

function processQueue(outcome: RefreshOutcome) {
  for (const p of pendingRefreshQueue) p.resolve(outcome)
  pendingRefreshQueue = []
}

/**
 * A single refresh attempt — no retry, no cross-tab coordination. Every failure mode is
 * caught HERE and turned into a `RefreshOutcome` rather than a thrown exception, so nothing
 * downstream needs its own try/catch to avoid mistaking "couldn't tell" for "definitely dead".
 */
async function refreshSessionToken(): Promise<RefreshOutcome> {
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) {
    lastReason = 'expired'
    return { kind: 'dead', reason: 'expired' }
  }

  const url = `${env.apiBaseUrl}/api/v1/auth/refresh`
  let res: Response
  try {
    // Refresh is the session's heartbeat: the server stamps last-active and re-reads the
    // device from these headers, so it must carry them like any other auth call.
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...clientHeaders(url) },
      body: JSON.stringify({ refresh_token: refreshToken }),
      credentials: 'include',
    })
  } catch {
    // `fetch` itself rejected — connection refused, DNS hiccup, wifi blip. This says
    // nothing about whether the refresh token is valid, so it must NOT be conflated with a
    // 401. The backend runs under `tsx watch`, so a plain file save produces exactly this
    // for a second or two; treating it as "session dead" was the actual bug being fixed.
    return { kind: 'transient' }
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      const reason = await reasonFromResponse(res)
      lastReason = reason
      return { kind: 'dead', reason }
    }
    // 408 (timeout), 429 (rate limited), and any 5xx are the backend or something in front
    // of it being briefly unavailable — not a verdict on this session.
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
      return { kind: 'transient' }
    }
    // Anything else non-ok (400, 404, ...) is unexpected for this endpoint but not
    // something a retry could fix, so there is no point calling it `transient`.
    lastReason = 'expired'
    return { kind: 'dead', reason: 'expired' }
  }

  let data: RefreshResponse
  try {
    data = (await res.json()) as RefreshResponse
  } catch {
    // 200 with an unparseable body is not a usable token either.
    lastReason = 'expired'
    return { kind: 'dead', reason: 'expired' }
  }
  const token = data.access_token
  if (token && typeof token === 'string') {
    tokenStorage.setAccessToken(token)
    return { kind: 'ok', token }
  }
  lastReason = 'expired'
  return { kind: 'dead', reason: 'expired' }
}

const TRANSIENT_RETRY_DELAY_MS = 500

/**
 * `tsx watch` typically comes back in well under a second, so one bounded retry after a
 * short delay absorbs a dev-server restart without the caller ever seeing a failure. This
 * is intentionally NOT a loop — a `transient` result from the retry itself is returned
 * as-is, letting the caller (the fetcher's automatic status-0 retry) handle anything longer.
 */
async function refreshSessionTokenWithRetry(): Promise<RefreshOutcome> {
  const first = await refreshSessionToken()
  if (first.kind !== 'transient') return first
  await new Promise((resolve) => setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS))
  return refreshSessionToken()
}

async function refreshWithQueue(): Promise<RefreshOutcome> {
  if (isRefreshing) {
    return new Promise<RefreshOutcome>((resolve) => {
      pendingRefreshQueue.push({ resolve })
    })
  }

  isRefreshing = true
  try {
    const outcome = await refreshSessionTokenWithRetry()
    processQueue(outcome)
    return outcome
  } catch {
    // Defensive only: `refreshSessionToken` already catches its own `fetch` and maps every
    // failure to a `RefreshOutcome`, so this should be unreachable. If it ever isn't,
    // queued callers must still resolve instead of hanging forever.
    const fallback: RefreshOutcome = { kind: 'transient' }
    processQueue(fallback)
    return fallback
  } finally {
    isRefreshing = false
  }
}

const REFRESH_LOCK_NAME = 'bs:auth:refresh'
const LAST_REFRESH_KEY = 'bs:auth:refresh:last'
const DEBOUNCE_MS = 2000

/**
 * The debounce follows the session's own store.
 *
 * For every remembered session this is `localStorage`, exactly as before — the cross-tab
 * sharing is the entire point there. But two TAB-SCOPED sessions in two tabs are genuinely
 * two different sessions, and a shared verdict would let a failed refresh in one sign the
 * other out without it ever asking the server. Scoping the key keeps that from happening.
 */
function debounceStore(): Storage {
  return tokenStorage.getScope() === 'session' ? sessionStorage : localStorage
}

/** `reason` rides along so a tab reusing another tab's failure reports it the same way. */
type LastRefresh = { ts: number; ok: boolean; reason?: SignOutReason }

function readLastRefresh(): LastRefresh | null {
  try {
    const raw = debounceStore().getItem(LAST_REFRESH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LastRefresh
    if (typeof parsed?.ts !== 'number' || typeof parsed?.ok !== 'boolean')
      return null
    return parsed
  } catch {
    return null
  }
}

function writeLastRefresh(ok: boolean): void {
  try {
    debounceStore().setItem(
      LAST_REFRESH_KEY,
      JSON.stringify({
        ts: Date.now(),
        ok,
        reason: ok ? undefined : lastReason,
      })
    )
  } catch {
    // storage disabled or quota exceeded — debounce just won't apply
  }
}

/**
 * Clears the cross-tab debounce. Called on sign-out and on sign-in so a new session never
 * inherits the previous one's verdict — a stale `{ok:true}` entry makes the first 401 of a
 * fresh session "reuse" a token instead of refreshing, and a stale `{ok:false}` makes it
 * give up without ever asking the server.
 */
export function clearRefreshDebounce(): void {
  // BOTH stores, unconditionally. This runs on sign-out — after `tokenStorage.clear()`, so
  // there is no session left to ask which store it lived in — and on sign-in, where the
  // previous session may well have used the other one.
  try {
    localStorage.removeItem(LAST_REFRESH_KEY)
  } catch {
    // storage disabled — nothing to clear
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(LAST_REFRESH_KEY)
    }
  } catch {
    // storage disabled — nothing to clear
  }
}

type ReuseResult = { use: false } | { use: true; outcome: RefreshOutcome }

/**
 * `rejectedToken` is the access token whose 401 we are currently handling. Reusing a recent
 * successful refresh is the whole point of the debounce, but handing back the very token
 * the server just rejected guarantees the retry 401s too — which is what kept the sign-out
 * loop spinning. In that case fall through to a real refresh.
 */
function tryReuseRecent(rejectedToken?: string | null): ReuseResult {
  const recent = readLastRefresh()
  if (!recent) return { use: false }
  if (Date.now() - recent.ts >= DEBOUNCE_MS) return { use: false }
  if (!recent.ok) {
    const reason = recent.reason ?? 'expired'
    lastReason = reason
    return { use: true, outcome: { kind: 'dead', reason } }
  }
  const stored = tokenStorage.getAccessToken()
  if (stored && rejectedToken && stored === rejectedToken) {
    return { use: false }
  }
  // Mirrors the pre-existing edge case where the debounce (localStorage, cross-tab) says
  // "ok" but this tab's own token storage has since been cleared out from under it — treat
  // it the same as a dead refresh rather than handing back a token that doesn't exist.
  return {
    use: true,
    outcome: stored
      ? { kind: 'ok', token: stored }
      : { kind: 'dead', reason: 'expired' },
  }
}

async function refreshWithCoordination(
  rejectedToken?: string | null
): Promise<RefreshOutcome> {
  const early = tryReuseRecent(rejectedToken)
  if (early.use) return early.outcome

  if (
    typeof navigator !== 'undefined' &&
    'locks' in navigator &&
    navigator.locks
  ) {
    try {
      return await navigator.locks.request(REFRESH_LOCK_NAME, async () => {
        const inside = tryReuseRecent(rejectedToken)
        if (inside.use) return inside.outcome

        const outcome = await refreshSessionTokenWithRetry()
        // A `transient` verdict must NEVER be written to the cross-tab debounce: within the
        // 2s window, every OTHER tab's `tryReuseRecent` would read it via the `!recent.ok`
        // branch and sign itself out immediately, without ever asking the server itself.
        // One flaky connection in one tab would cascade into every tab's session dying.
        if (outcome.kind !== 'transient') {
          writeLastRefresh(outcome.kind === 'ok')
        }
        return outcome
      })
    } catch {
      return refreshWithQueue()
    }
  }

  return refreshWithQueue()
}

export const sessionManager = {
  async refreshAccessToken(
    rejectedToken?: string | null
  ): Promise<RefreshOutcome> {
    const outcome = await refreshWithCoordination(rejectedToken)
    // Tokens are only ever cleared on a PROVEN-dead session. A `transient` outcome leaves
    // storage and the auth store completely untouched so the caller can retry later with
    // the same credentials still in place.
    if (outcome.kind === 'dead') {
      tokenStorage.clear()
      authStore.getState().logout()
    }
    return outcome
  },
  /** Only meaningful right after `refreshAccessToken()` returned a `dead` outcome. */
  signOutReason(): SignOutReason {
    return lastReason
  },
} as const
