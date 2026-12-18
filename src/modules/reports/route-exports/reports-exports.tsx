import { createFileRoute } from '@tanstack/react-router'

import { parseExportsSearch } from '../model/types'
import { ReportExportsPage } from '../pages/report-exports-page'

export const Route = createFileRoute('/_app/reports/exports')({
  validateSearch: parseExportsSearch,
  component: ReportExportsPage,
})
