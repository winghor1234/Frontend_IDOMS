import { createFileRoute } from '@tanstack/react-router'

import { RoleDetailPage } from '@/modules/platform/roles/pages/role-detail-page'

export const Route = createFileRoute('/_app/platform/roles/$roleId/')({
  // Identity parse for now — the single place P10–P13 flips to a strict int parse.
  params: {
    parse: ({ roleId }) => ({ roleId }),
    stringify: ({ roleId }) => ({ roleId: String(roleId) }),
  },
  component: function RoleDetailRoute() {
    const { roleId } = Route.useParams()
    return <RoleDetailPage roleId={roleId} />
  },
})
