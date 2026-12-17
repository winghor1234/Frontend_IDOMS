import { createFileRoute } from '@tanstack/react-router'

import { parseCertificateDocSearch } from '../model/types'
import { CertificateDetailPage } from '../pages/certificate-detail-page'

export const Route = createFileRoute('/_app/certificates/$certificateId')({
  validateSearch: parseCertificateDocSearch,
  component: CertificateDetailPage,
})
