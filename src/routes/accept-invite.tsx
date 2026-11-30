import { createFileRoute } from '@tanstack/react-router'

import { AcceptInvitePage } from '@/modules/platform/auth/pages/accept-invite-page'

/**
 * PUBLIC route — a top-level sibling of `_app` / `_guest`, for exactly the reason
 * `/reset-password` is one.
 *
 * It used to live under `_guest`, whose `beforeLoad` redirects anyone holding an access
 * token to `/dashboard`. That silently swallowed the invite: a user who ALREADY has an
 * account and is invited to a second organization — a documented branch in the backend's
 * `acceptInvite` — clicked the emailed link while signed in and landed on the dashboard
 * with the token discarded and no way to accept.
 *
 * The opaque `?token=` is the credential; the page resolves the org from it.
 */
export const Route = createFileRoute('/accept-invite')({
  component: AcceptInvitePage,
})
