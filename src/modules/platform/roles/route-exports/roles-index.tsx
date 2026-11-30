import { createFileRoute } from '@tanstack/react-router'

import { RolesPage } from '@/modules/platform/roles/pages/roles-page'

export const Route = createFileRoute('/_app/platform/roles/')({
  component: RolesPage,
})
