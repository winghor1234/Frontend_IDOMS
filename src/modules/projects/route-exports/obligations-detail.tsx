import { createFileRoute } from '@tanstack/react-router'

import { ObligationDetailPage } from '@/modules/projects/pages/obligation-detail-page'

export const Route = createFileRoute('/_app/obligations/$obligationId')({
  component: ObligationDetailPage,
})
