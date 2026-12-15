import { createFileRoute } from '@tanstack/react-router'

import { ReceiptPage } from '../pages/receipt-page'

export const Route = createFileRoute('/_app/finance/receipts/$paymentId')({
  component: ReceiptPage,
})
