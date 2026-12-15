import { createFileRoute } from '@tanstack/react-router'

import { parseReceiptListSearch } from '../model/types'
import { ReceiptsPage } from '../pages/receipts-page'

export const Route = createFileRoute('/_app/finance/receipts/')({
  validateSearch: parseReceiptListSearch,
  component: ReceiptsPage,
})
