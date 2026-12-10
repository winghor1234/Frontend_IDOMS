import { createFileRoute } from '@tanstack/react-router'

import { parseQueueSearch } from '../model/types'
import { QueuePage } from '../pages/queue-page'

export const Route = createFileRoute('/_app/approvals/')({
  validateSearch: parseQueueSearch,
  component: QueuePage,
})
