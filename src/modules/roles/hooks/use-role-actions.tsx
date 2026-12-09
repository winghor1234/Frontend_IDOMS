import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { useRoleWrite } from '../api/queries'
import {
  type RoleConfirm,
  RoleConfirmDialog,
} from '../components/role-confirm-dialog'
import type { Role } from '../model/types'

/**
 * (De)activate and delete a role behind the design's confirmations. Render `dialog` once
 * in the page.
 */
export function useRoleActions(onDeleted?: (r: Role) => void) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const write = useRoleWrite()
  const [confirm, setConfirm] = useState<RoleConfirm | null>(null)

  async function run() {
    if (!confirm) return
    const { kind, role } = confirm
    try {
      if (kind === 'delete') {
        await write.mutateAsync({ kind: 'remove', id: role.id })
        toast.success(k('toast.deleted', { name: role.name }))
        onDeleted?.(role)
      } else {
        await write.mutateAsync({
          kind: 'update',
          id: role.id,
          body: { is_active: !role.is_active },
        })
        toast.success(
          k(role.is_active ? 'toast.deactivated' : 'toast.activated', {
            name: role.name,
          })
        )
      }
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
    setConfirm(null)
  }

  const dialog = (
    <RoleConfirmDialog
      confirm={confirm}
      busy={write.isPending}
      onCancel={() => setConfirm(null)}
      onConfirm={run}
    />
  )
  return {
    askToggle: (role: Role) => setConfirm({ kind: 'toggle', role }),
    askDelete: (role: Role) => setConfirm({ kind: 'delete', role }),
    dialog,
    busy: write.isPending,
  }
}
