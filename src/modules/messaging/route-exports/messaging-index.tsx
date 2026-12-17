import { createFileRoute } from '@tanstack/react-router'

import { MessagingDashboardPage } from '../pages/messaging-dashboard-page'

export const Route = createFileRoute('/_app/messaging/')({
  component: MessagingDashboardPage,
})
