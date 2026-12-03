import { createFileRoute } from '@tanstack/react-router'

import { CertificateVerifyPage } from '@/modules/certificates/pages/certificate-verify-page'

/**
 * PUBLIC route — the QR code on a printed certificate opens it. A top-level sibling of
 * `_app` / `_guest` so it works signed-out AND signed-in; the opaque `?token=` is the key.
 */
export const Route = createFileRoute('/verify-certificate')({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: search.token != null ? String(search.token) : undefined,
  }),
  component: VerifyCertificateRoute,
})

function VerifyCertificateRoute() {
  const { token } = Route.useSearch()
  return <CertificateVerifyPage token={token} />
}
