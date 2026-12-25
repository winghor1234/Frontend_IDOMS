import { createFileRoute } from '@tanstack/react-router'

import { parseAuditDetailSearch } from '../model/types'
import { AuditDetailPage } from '../pages/audit-detail-page'

export const Route = createFileRoute('/_app/audits/$auditId/')({
  validateSearch: parseAuditDetailSearch,
  component: AuditDetailPage,
})
