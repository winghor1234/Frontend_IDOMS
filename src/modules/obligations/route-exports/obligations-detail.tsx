import { createFileRoute } from '@tanstack/react-router'

import { parseOblDetailSearch } from '../model/detail.rules'
import { ObligationDetailPage } from '../pages/obligation-detail-page'

export const Route = createFileRoute('/_app/obligations/$obligationId/')({
  validateSearch: parseOblDetailSearch,
  component: ObligationDetailPage,
})
