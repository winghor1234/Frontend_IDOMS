import { createFileRoute } from '@tanstack/react-router'

import { parsePaymentListSearch } from '../model/types'
import { PaymentsPage } from '../pages/payments-page'

export const Route = createFileRoute('/_app/finance/payments/')({
  validateSearch: parsePaymentListSearch,
  component: PaymentsPage,
})
