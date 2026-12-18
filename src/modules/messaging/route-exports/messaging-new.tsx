import { createFileRoute } from '@tanstack/react-router'

import { parseComposeSearch } from '../model/types'
import { MessageComposePage } from '../pages/message-compose-page'

export const Route = createFileRoute('/_app/messaging/new')({
  validateSearch: parseComposeSearch,
  component: MessageComposePage,
})
