import { createFileRoute } from '@tanstack/react-router'

import { FinancePage } from '../pages/finance-page'

export const Route = createFileRoute('/_app/finance/')({
  component: FinancePage,
})
