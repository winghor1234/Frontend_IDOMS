import { createFileRoute } from '@tanstack/react-router'

import { OverviewPage } from '@/modules/projects/pages/overview-page'

export const Route = createFileRoute('/_app/dashboard/')({
  component: OverviewPage,
})
