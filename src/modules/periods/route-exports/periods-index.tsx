import { createFileRoute } from '@tanstack/react-router'

import { parsePeriodListSearch } from '../model/types'
import { PeriodsPage } from '../pages/periods-page'

export const Route = createFileRoute('/_app/periods/')({
  validateSearch: parsePeriodListSearch,
  component: PeriodsPage,
})
