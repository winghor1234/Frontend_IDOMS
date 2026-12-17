import { createFileRoute } from '@tanstack/react-router'

import { CertificateVerifyPage } from '@/modules/certificates/pages/certificate-verify-page'
import { searchText } from '@/modules/common/model/search-params'

/**
 * PUBLIC route — the QR code on a printed certificate opens it (`?token=`), or a visitor types
 * the printed code (`?code=`). A top-level sibling of `_app` / `_guest` so it works signed-out
 * AND signed-in.
 */
export const Route = createFileRoute('/verify-certificate')({
  validateSearch: (
    search: Record<string, unknown>
  ): { token?: string; code?: string } => ({
    token: searchText(search.token),
    code: searchText(search.code),
  }),
  component: VerifyCertificateRoute,
})

function VerifyCertificateRoute() {
  const { token, code } = Route.useSearch()
  return <CertificateVerifyPage keyValue={token ?? code} />
}
