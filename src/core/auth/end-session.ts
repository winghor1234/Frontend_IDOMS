import { authStore } from '@/core/auth/auth-store'
import {
  clearRefreshDebounce,
  type SignOutReason,
} from '@/core/auth/session-manager'
import { tokenStorage } from '@/core/auth/token'

/**
 * The ONE way the app is allowed to sign a user out and bounce them to /login.
 *
 * It exists because the old inline `window.location.assign('/login')` in the fetcher
 * produced a reload loop on re-login. Two properties are load-bearing:
 *
 *  1. **Tokens are cleared BEFORE navigating.** `_guest.beforeLoad` redirects any
 *     token-holder to /dashboard, so leaving a token behind turns the bounce into a
 *     `/login → /dashboard → 401 → /login` cycle of full document loads. That cycle only
 *     broke when the token finally went away on its own, which is the 5-10 seconds of
 *     "reloading" users reported.
 *  2. **Only the first caller navigates.** A dashboard fires many queries in parallel;
 *     when the session dies they all 401 at once and each one used to issue its own
 *     `assign()`. One sign-out must mean one navigation.
 */
let redirecting = false

/** Tests only — module state survives between cases in the same file. */
export function resetEndSessionForTests(): void {
  redirecting = false
}

function safeReturnTo(): string | null {
  const { pathname, search, hash } = window.location
  // Already on the sign-in screen: re-encoding it would nest `returnTo` inside itself
  // on every lap ("?returnTo=%2Flogin%3FreturnTo%3D..."), which is how the old loop
  // grew its URL until it hit the browser's limit.
  if (pathname === '/login') return null
  const here = pathname + search + hash
  // `//evil.com` is a protocol-relative URL, i.e. an open redirect.
  return here.startsWith('/') && !here.startsWith('//') ? here : '/dashboard'
}

export function endSession(reason: SignOutReason): void {
  if (redirecting) return
  redirecting = true

  // `logout()` clears the tokens too, but do it explicitly first: if the store ever
  // throws, the guard must not be left with a live token to bounce on.
  tokenStorage.clear()
  authStore.getState().logout()
  // A stale `{ok:true}` entry makes the next session's first 401 "reuse" a token that was
  // already rejected instead of refreshing. Start the next sign-in clean.
  clearRefreshDebounce()

  const returnTo = safeReturnTo()
  const params = new URLSearchParams()
  if (returnTo) params.set('returnTo', returnTo)
  params.set('reason', reason)
  window.location.assign(`/login?${params.toString()}`)
}
