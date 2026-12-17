import { createFileRoute } from '@tanstack/react-router'

import { ImportsDashboardPage } from '../pages/imports-dashboard-page'

export const Route = createFileRoute('/_app/imports/')({
  component: ImportsDashboardPage,
})
