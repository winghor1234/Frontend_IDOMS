import { type ReactNode, useEffect } from 'react'
import { ApiError } from '@/core/api/api-error'
import { useMe } from '@/core/auth/auth-hooks'
import { authStore } from '@/core/auth/auth-store'
import { tokenStorage } from '@/core/auth/token'

/**
 * Seats the session on page load and keeps it fresh for the rest of it.
 *
 * This used to call `authService.fetchMe()` by hand in a mount-once effect, which left the
 * `['me']` query with no observer anywhere in the app: every
 * `invalidateQueries({ queryKey: queryKeys.me() })` matched zero queries and silently
 * refetched nothing (TanStack reports no error for that — see the note in
 * `core/api/query-keys.ts`). So `authStore.entitlements` — and with it every limit reading —
 * stayed frozen at whatever it was when the page loaded: delete a user or a branch and the
 * usage numbers never moved. Mounting the real query here is what makes those invalidations
 * do something.
 *
 * `useMe` owns the `setAuth` mirror and the active-branch repair, so this component is now
 * only responsible for the three cases a query has no opinion about.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { isError, error } = useMe()

  useEffect(() => {
    // `useMe` is disabled without a token, so it never settles — the app would sit on the
    // loading splash forever waiting for a request that is never sent.
    if (!tokenStorage.getAccessToken()) {
      authStore.getState().setLoading(false)
      return
    }
    if (!isError) return
    // A 401 has already been handled by the fetcher (tokens cleared, bounce to /login in
    // flight) — there is nothing left to do. Anything else is a transient server or
    // network failure, and throwing the session away over one bad /me response used to
    // sign people out on a 500: no token, so the next request 401s for real.
    if (error instanceof ApiError && error.status === 401) return
    authStore.getState().setLoading(false)
  }, [isError, error])

  return <>{children}</>
}
