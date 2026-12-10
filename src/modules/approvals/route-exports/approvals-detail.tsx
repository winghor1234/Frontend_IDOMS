import { createFileRoute } from '@tanstack/react-router'

import { RequestPage } from '../pages/request-page'

export const Route = createFileRoute('/_app/approvals/$requestId')({
  component: RequestPage,
})
