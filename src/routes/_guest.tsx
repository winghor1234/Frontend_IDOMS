import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { AuthLayout } from '@/app/layouts/auth-layout'
import { tokenStorage } from '@/core/auth/token'

/**
 * A `reason=` / `returnTo=` in the URL means we got here from a forced sign-out, not from a
 * user browsing to /login. Bouncing that back into the app is what turned one dead request
 * into a loop of full page loads: /login → /dashboard → 401 → /login → ... `endSession`
 * clears the tokens now, so this should never trigger — it stays as a backstop, because the
 * failure mode is a reload loop rather than a stray render.
 */
function arrivedFromSignOut(): boolean {
  const params = new URLSearchParams(window.location.search)
  return params.has('reason') || params.has('returnTo')
}

export const Route = createFileRoute('/_guest')({
  beforeLoad: () => {
    if (tokenStorage.getAccessToken() && !arrivedFromSignOut()) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: () => (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  ),
})
