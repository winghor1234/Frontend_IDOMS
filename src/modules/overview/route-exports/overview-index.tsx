import { createFileRoute } from '@tanstack/react-router'

import { parseOverviewSearch } from '../model/types'
import { OverviewPage } from '../pages/overview-page'

export const Route = createFileRoute('/_app/dashboard/')({
  validateSearch: parseOverviewSearch,
  component: OverviewPage,
})
