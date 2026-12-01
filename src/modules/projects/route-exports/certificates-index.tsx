import { createFileRoute } from '@tanstack/react-router'

import { CertificatesPage } from '@/modules/projects/pages/certificates-page'

export const Route = createFileRoute('/_app/certificates/')({
  component: CertificatesPage,
})
