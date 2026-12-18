import { createFileRoute } from '@tanstack/react-router'

import { parseComplaintReportSearch } from '../model/types'
import { ComplaintReportPage } from '../pages/complaint-report-page'

export const Route = createFileRoute('/_app/complaints/report')({
  validateSearch: parseComplaintReportSearch,
  component: ComplaintReportPage,
})
