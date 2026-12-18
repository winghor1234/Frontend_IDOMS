import { createFileRoute } from '@tanstack/react-router'

import { AuditEditPage } from '../pages/audit-form-page'

export const Route = createFileRoute('/_app/audits/$auditId/edit')({
  component: AuditEditPage,
})
