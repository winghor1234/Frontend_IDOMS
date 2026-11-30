import { createFileRoute } from '@tanstack/react-router'

import { RoleCreatePage } from '@/modules/platform/roles/pages/role-create-page'

export const Route = createFileRoute('/_app/platform/roles/create')({
  component: RoleCreatePage,
})
