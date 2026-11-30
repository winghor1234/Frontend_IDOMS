import { createFileRoute } from '@tanstack/react-router'

import { AuditLogsPage } from '@/modules/platform/audit-logs/pages/audit-logs-page'

export const Route = createFileRoute('/_app/platform/audit-logs/')({
  component: AuditLogsPage,
})
