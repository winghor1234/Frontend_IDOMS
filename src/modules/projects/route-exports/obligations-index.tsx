import { createFileRoute } from '@tanstack/react-router'

import { ObligationsPage } from '@/modules/projects/pages/obligations-page'

export const Route = createFileRoute('/_app/obligations/')({
  component: ObligationsPage,
})
