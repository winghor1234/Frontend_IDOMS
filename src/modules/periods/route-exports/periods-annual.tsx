import { createFileRoute } from '@tanstack/react-router'

import { parseAnnualSearch } from '../model/types'
import { AnnualPage } from '../pages/annual-page'

export const Route = createFileRoute('/_app/periods/annual')({
  validateSearch: parseAnnualSearch,
  component: AnnualPage,
})
