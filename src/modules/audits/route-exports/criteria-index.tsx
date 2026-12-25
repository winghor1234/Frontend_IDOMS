import { createFileRoute } from '@tanstack/react-router'

import { CriteriaPage } from '../pages/criteria-page'

export const Route = createFileRoute('/_app/audits/criteria/')({
  component: CriteriaPage,
})
