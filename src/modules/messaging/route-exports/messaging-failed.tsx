import { createFileRoute } from '@tanstack/react-router'

import { MessagingFailedPage } from '../pages/messaging-failed-page'

export const Route = createFileRoute('/_app/messaging/history/failed')({
  component: MessagingFailedPage,
})
