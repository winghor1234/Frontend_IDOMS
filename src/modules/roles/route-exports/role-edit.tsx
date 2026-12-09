import { createFileRoute } from '@tanstack/react-router'
import { RoleEditPage } from '../pages/role-form-page'

export const Route = createFileRoute('/_app/platform/roles/$roleId/edit')({
  component: RoleEditPage,
})
