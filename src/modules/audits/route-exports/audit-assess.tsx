import { createFileRoute } from '@tanstack/react-router'

import { AuditAssessPage } from '../pages/audit-assess-page'

export const Route = createFileRoute('/_app/audits/$auditId/assess')({
  component: AuditAssessPage,
})
