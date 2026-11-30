import { createFileRoute } from '@tanstack/react-router'

import { ForgotPasswordPage } from '@/modules/platform/auth/pages/forgot-password-page'

/**
 * Under `_guest` on purpose, unlike `/reset-password`: someone already signed in has no
 * use for this page (they change their password under /me), so the layout's bounce to
 * /dashboard is the right behaviour here rather than the bug it was for the emailed
 * links.
 */
export const Route = createFileRoute('/_guest/forgot-password')({
  component: ForgotPasswordPage,
})
