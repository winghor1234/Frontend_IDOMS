import { createFileRoute } from '@tanstack/react-router'

import { MessageDetailPage } from '../pages/message-detail-page'

export const Route = createFileRoute('/_app/messaging/history/$messageId/')({
  component: MessageDetailPage,
})
