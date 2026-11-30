import { createFileRoute } from '@tanstack/react-router'

import { PermissionGate } from '@/core/permissions/permission-gate'
import { NoAccessState } from '@/shared/components/states/no-access-state'

import { TrashCenterPage } from '../pages/TrashCenterPage'

export const Route = createFileRoute('/_app/trash/')({
  component: () => (
    <PermissionGate
      permission="modules.restore"
      mode="hide"
      fallback={<NoAccessState />}
    >
      <TrashCenterPage />
    </PermissionGate>
  ),
})
