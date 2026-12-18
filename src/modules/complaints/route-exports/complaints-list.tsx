import { createFileRoute } from '@tanstack/react-router'

import { parseComplaintListSearch } from '../model/types'
import { ComplaintsListPage } from '../pages/complaints-list-page'

export const Route = createFileRoute('/_app/complaints/list')({
  validateSearch: parseComplaintListSearch,
  component: ComplaintsListPage,
})
