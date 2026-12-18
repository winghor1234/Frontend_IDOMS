import { createFileRoute } from '@tanstack/react-router'

import { parseReportSearch } from '../model/types'
import { ReportsPage } from '../pages/reports-page'

export const Route = createFileRoute('/_app/reports/')({
  validateSearch: parseReportSearch,
  component: () => <ReportsPage view={false} />,
})
