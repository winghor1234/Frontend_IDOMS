import { createFileRoute } from '@tanstack/react-router'

import { PaymentDetailPage } from '../pages/payment-detail-page'

export const Route = createFileRoute('/_app/finance/payments/$paymentId')({
  component: PaymentDetailPage,
})
