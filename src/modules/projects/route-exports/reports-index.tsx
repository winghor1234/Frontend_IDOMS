import { createFileRoute } from '@tanstack/react-router'

import { ReportsPage } from '@/modules/projects/pages/reports-page'

export const Route = createFileRoute('/_app/reports/')({
  component: ReportsPage,
})
