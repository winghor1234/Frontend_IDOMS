import { createFileRoute } from '@tanstack/react-router'

import { VerifyEmailChangePage } from '@/modules/platform/me/pages/verify-email-change-page'

/**
 * PUBLIC route — deliberately a top-level sibling of `_app` / `_guest`, so it is
 * reachable both signed-out (the common case: opening the link from the new
 * inbox) AND signed-in (`_guest` would bounce an authenticated user to the
 * dashboard). The opaque `?token=` is the credential.
 */
export const Route = createFileRoute('/verify-email-change')({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    // Coerce defensively — TanStack turns an all-digit `?token=` into a number.
    token: search.token != null ? String(search.token) : undefined,
  }),
  component: VerifyEmailChangeRoute,
})

function VerifyEmailChangeRoute() {
  const { token } = Route.useSearch()
  return <VerifyEmailChangePage token={token} />
}
