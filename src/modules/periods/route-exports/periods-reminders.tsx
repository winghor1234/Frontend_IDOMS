import { createFileRoute } from '@tanstack/react-router'

import { RemindersPage } from '../pages/reminders-page'

export const Route = createFileRoute('/_app/periods/reminders')({
  component: RemindersPage,
})
