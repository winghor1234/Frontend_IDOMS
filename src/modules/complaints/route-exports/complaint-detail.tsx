import { createFileRoute } from '@tanstack/react-router'

import { parseComplaintDetailSearch } from '../model/types'
import { ComplaintDetailPage } from '../pages/complaint-detail-page'

export const Route = createFileRoute('/_app/complaints/$complaintId/')({
  validateSearch: parseComplaintDetailSearch,
  component: ComplaintDetailPage,
})
