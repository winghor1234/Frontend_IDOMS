import { createFileRoute } from '@tanstack/react-router'

import { PeriodDetailPage } from '../pages/period-detail-page'

export const Route = createFileRoute('/_app/periods/$periodId/')({
  component: PeriodDetailPage,
})
