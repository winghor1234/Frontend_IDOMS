import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { useGeoWrite } from '../api/queries'
import { DeleteAreaDialog } from '../components/delete-area-dialog'
import type { GeoArea } from '../model/types'

/**
 * Deactivate / reactivate and delete an area, with the design's toasts and delete dialog.
 * Render `dialog` once in the page.
 */
export function useGeoActions(onDeleted?: (a: GeoArea) => void) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  const write = useGeoWrite()
  const [deleting, setDeleting] = useState<GeoArea | null>(null)
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))

  async function toggle(a: GeoArea) {
    try {
      await write.mutateAsync({
        kind: 'update',
        id: a.id,
        body: { is_active: !a.is_active },
      })
      toast.success(
        k(a.is_active ? 'deactivated' : 'activated', { name: a.name_lo })
      )
    } catch (e) {
      fail(e)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    try {
      await write.mutateAsync({ kind: 'remove', id: deleting.id })
      toast.success(k('deleted', { name: deleting.name_lo }))
      onDeleted?.(deleting)
    } catch (e) {
      fail(e)
    }
    setDeleting(null)
  }

  const dialog = (
    <DeleteAreaDialog
      area={deleting}
      busy={write.isPending}
      onCancel={() => setDeleting(null)}
      onConfirm={confirmDelete}
    />
  )
  return { toggle, askDelete: setDeleting, dialog, busy: write.isPending }
}
