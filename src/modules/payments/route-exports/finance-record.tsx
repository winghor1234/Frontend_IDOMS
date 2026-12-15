import { createFileRoute } from '@tanstack/react-router'

import { parseRecordSearch } from '../model/types'
import { RecordPaymentPage } from '../pages/record-payment-page'

export const Route = createFileRoute('/_app/finance/record')({
  validateSearch: parseRecordSearch,
  component: RecordPaymentPage,
})
