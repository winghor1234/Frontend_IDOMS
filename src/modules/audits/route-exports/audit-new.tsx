import { createFileRoute } from '@tanstack/react-router'

import { parseAuditNewSearch } from '../model/types'
import { AuditCreatePage } from '../pages/audit-form-page'

export const Route = createFileRoute('/_app/audits/new')({
  validateSearch: parseAuditNewSearch,
  component: AuditCreatePage,
})
