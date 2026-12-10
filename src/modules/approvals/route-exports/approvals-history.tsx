import { createFileRoute } from '@tanstack/react-router'

import { parseHistorySearch } from '../model/types'
import { HistoryPage } from '../pages/history-page'

export const Route = createFileRoute('/_app/approvals/history')({
  validateSearch: parseHistorySearch,
  component: HistoryPage,
})
