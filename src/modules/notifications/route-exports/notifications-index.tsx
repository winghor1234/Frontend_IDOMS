import { createFileRoute } from '@tanstack/react-router'

import { NotificationsPage } from '@/modules/notifications/pages/notifications-page'

export const Route = createFileRoute('/_app/notifications/')({
  component: NotificationsPage,
})
