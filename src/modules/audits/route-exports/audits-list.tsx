import { createFileRoute } from '@tanstack/react-router'

import { parseAuditListSearch } from '../model/types'
import { AuditsListPage } from '../pages/audits-list-page'

export const Route = createFileRoute('/_app/audits/list')({
  validateSearch: parseAuditListSearch,
  component: AuditsListPage,
})
