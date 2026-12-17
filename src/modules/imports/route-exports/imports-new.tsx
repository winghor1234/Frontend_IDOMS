import { createFileRoute } from '@tanstack/react-router'

import { parseStartSearch } from '../model/types'
import { ImportStartPage } from '../pages/import-start-page'

export const Route = createFileRoute('/_app/imports/new')({
  validateSearch: parseStartSearch,
  component: ImportStartPage,
})
