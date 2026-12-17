import { createFileRoute } from '@tanstack/react-router'

import { parseHistorySearch } from '../model/types'
import { MessagingHistoryPage } from '../pages/messaging-history-page'

export const Route = createFileRoute('/_app/messaging/history/')({
  validateSearch: parseHistorySearch,
  component: MessagingHistoryPage,
})
