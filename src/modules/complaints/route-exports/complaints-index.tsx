import { createFileRoute } from '@tanstack/react-router'

import { ComplaintsOverviewPage } from '../pages/complaints-overview-page'

export const Route = createFileRoute('/_app/complaints/')({
  component: ComplaintsOverviewPage,
})
