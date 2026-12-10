import { createFileRoute } from '@tanstack/react-router'

import { parseOblListSearch } from '../model/list.rules'
import { ObligationsPage } from '../pages/obligations-page'

export const Route = createFileRoute('/_app/obligations/')({
  validateSearch: parseOblListSearch,
  component: ObligationsPage,
})
