import { createFileRoute } from '@tanstack/react-router'

import { MessageComposePage } from '../pages/message-compose-page'

export const Route = createFileRoute('/_app/messaging/new')({
  component: MessageComposePage,
})
