import { createFileRoute } from '@tanstack/react-router'

import { CertificateDetailPage } from '@/modules/projects/pages/certificate-detail-page'

export const Route = createFileRoute('/_app/certificates/$certificateId')({
  component: CertificateDetailPage,
})
