import { createFileRoute } from '@tanstack/react-router'
import { parseRoleDetailSearch } from '../model/types'
import { RoleDetailPage } from '../pages/role-detail-page'

export const Route = createFileRoute('/_app/platform/roles/$roleId/')({
  validateSearch: parseRoleDetailSearch,
  component: RoleDetailPage,
})
