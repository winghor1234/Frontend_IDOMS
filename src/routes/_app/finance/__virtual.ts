import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/payments/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/finance-index.tsx`),
  route('/payments', [
    index(`${re}/finance-payments.tsx`),
    route('/$paymentId', `${re}/finance-payment-detail.tsx`),
  ]),
  route('/receipts', [
    index(`${re}/finance-receipts.tsx`),
    route('/$paymentId', `${re}/finance-receipt.tsx`),
  ]),
  route('/record', `${re}/finance-record.tsx`),
])
