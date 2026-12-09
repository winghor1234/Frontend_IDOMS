import { createFileRoute } from '@tanstack/react-router'
import { parseRoleCreateSearch } from '../model/types'
import { RoleCreatePage } from '../pages/role-form-page'

export const Route = createFileRoute('/_app/platform/roles/create')({
  validateSearch: parseRoleCreateSearch,
  component: RoleCreatePage,
})
