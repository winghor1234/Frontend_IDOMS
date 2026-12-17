import { createFileRoute } from '@tanstack/react-router'

import { MessageEditPage } from '../pages/message-compose-page'

export const Route = createFileRoute('/_app/messaging/history/$messageId/edit')(
  {
    component: MessageEditPage,
  }
)
