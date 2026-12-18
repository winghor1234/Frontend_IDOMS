import { createFileRoute } from '@tanstack/react-router'

import { parseAuditHistorySearch } from '../model/types'
import { AuditHistoryPage } from '../pages/audit-history-page'

export const Route = createFileRoute('/_app/audits/history')({
  validateSearch: parseAuditHistorySearch,
  component: AuditHistoryPage,
})
