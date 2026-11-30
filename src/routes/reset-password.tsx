import { createFileRoute } from '@tanstack/react-router'

import { ResetPasswordPage } from '@/modules/platform/auth/pages/reset-password-page'

/**
 * PUBLIC route — deliberately a top-level sibling of `_app` / `_guest`, so it is
 * reachable both signed-out (the common case: opening the emailed link) AND
 * signed-in (an admin checking the link they just issued for themselves;
 * `_guest` would bounce an authenticated user to the dashboard). The opaque
 * `?token=` is the credential.
 */
export const Route = createFileRoute('/reset-password')({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    // Coerce defensively — TanStack turns an all-digit `?token=` into a number,
    // and the root route drops every search param it doesn't declare.
    token: search.token != null ? String(search.token) : undefined,
  }),
  component: ResetPasswordRoute,
})

function ResetPasswordRoute() {
  const { token } = Route.useSearch()
  return <ResetPasswordPage token={token} />
}
