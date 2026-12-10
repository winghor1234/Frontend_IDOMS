import { createFileRoute } from '@tanstack/react-router'

import { parseBranchListSearch } from '../model/types'
import { BranchesPage } from '../pages/branches-page'

export const Route = createFileRoute('/_app/branches/')({
  validateSearch: parseBranchListSearch,
  component: BranchesPage,
})
