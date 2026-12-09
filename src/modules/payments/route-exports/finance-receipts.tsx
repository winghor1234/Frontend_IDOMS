import { createFileRoute } from '@tanstack/react-router'

import { ReceiptsPage } from '../pages/receipts-page'

export const Route = createFileRoute('/_app/finance/receipts')({
  component: ReceiptsPage,
})
