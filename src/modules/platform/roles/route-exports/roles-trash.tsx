import { createFileRoute } from '@tanstack/react-router'
import { ShieldIcon } from 'lucide-react'

import { queryKeys } from '@/core/api/query-keys'
import { PermissionGate } from '@/core/permissions/permission-gate'
import { NoAccessState } from '@/shared/components/states/no-access-state'
import { registerTrashResource, TrashPage } from '@/shared/trash'

/**
 * Registered at module scope so the shared Trash page can invalidate the roles cache after a
 * restore. Roles are cached under the GLOBAL `queryKeys.roles()` rather than a module-local
 * factory — passed by reference for the same reason every other module passes its own `all`:
 * TanStack reports no error when an invalidation matches zero queries, so a retyped literal
 * would leave a restored role invisible until the next hard reload.
 */
registerTrashResource({
  resource: 'roles',
  queryKey: queryKeys.roles(),
  backHref: '/platform/roles',
  icon: ShieldIcon,
})

export const Route = createFileRoute('/_app/platform/roles/trash')({
  component: () => (
    <PermissionGate
      permission="modules.restore"
      mode="hide"
      fallback={<NoAccessState />}
    >
      <TrashPage resource="roles" />
    </PermissionGate>
  ),
})
