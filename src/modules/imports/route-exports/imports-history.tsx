import { createFileRoute } from '@tanstack/react-router'

import { parseHistorySearch } from '../model/types'
import { ImportHistoryPage } from '../pages/import-history-page'

export const Route = createFileRoute('/_app/imports/history')({
  validateSearch: parseHistorySearch,
  component: ImportHistoryPage,
})
