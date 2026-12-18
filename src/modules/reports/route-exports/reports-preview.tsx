import { createFileRoute } from '@tanstack/react-router'

import { parsePreviewSearch } from '../model/types'
import { ReportPreviewPage } from '../pages/report-preview-page'

export const Route = createFileRoute('/_app/reports/preview')({
  validateSearch: parsePreviewSearch,
  component: ReportPreviewPage,
})
