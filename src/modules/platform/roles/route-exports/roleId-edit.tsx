import { createFileRoute } from '@tanstack/react-router'

import { RoleEditPage } from '@/modules/platform/roles/pages/role-edit-page'

export const Route = createFileRoute('/_app/platform/roles/$roleId/edit')({
  // Identity parse for now — the single place P10–P13 flips to a strict int parse.
  params: {
    parse: ({ roleId }) => ({ roleId }),
    stringify: ({ roleId }) => ({ roleId: String(roleId) }),
  },
  component: function RoleEditRoute() {
    const { roleId } = Route.useParams()
    return <RoleEditPage roleId={roleId} />
  },
})
