import { createFileRoute } from '@tanstack/react-router'

import { parseCertificateListSearch } from '../model/types'
import { CertificatesPage } from '../pages/certificates-page'

export const Route = createFileRoute('/_app/certificates/')({
  validateSearch: parseCertificateListSearch,
  component: CertificatesPage,
})
