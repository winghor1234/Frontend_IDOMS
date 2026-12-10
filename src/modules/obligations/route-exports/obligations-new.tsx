import { createFileRoute } from '@tanstack/react-router'

import { parseOblNewSearch } from '../model/form.rules'
import { ObligationCreatePage } from '../pages/obligation-form-page'

export const Route = createFileRoute('/_app/obligations/new')({
  validateSearch: parseOblNewSearch,
  component: ObligationCreatePage,
})
