import { createFileRoute } from '@tanstack/react-router'

import { parseYearSearch } from '../model/types'
import { AuditsOverviewPage } from '../pages/audits-overview-page'

export const Route = createFileRoute('/_app/audits/')({
  validateSearch: parseYearSearch,
  component: AuditsOverviewPage,
})
