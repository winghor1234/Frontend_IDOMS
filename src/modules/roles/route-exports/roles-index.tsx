import { createFileRoute } from '@tanstack/react-router'
import { parseRoleListSearch } from '../model/types'
import { RolesPage } from '../pages/roles-page'

export const Route = createFileRoute('/_app/platform/roles/')({
  validateSearch: parseRoleListSearch,
  component: RolesPage,
})
