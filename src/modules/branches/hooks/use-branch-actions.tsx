import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { branchesApi } from '../api/client'
import { useBranchWrite } from '../api/queries'
import {
  type BranchConfirm,
  BranchConfirmDialog,
} from '../components/branch-confirm-dialog'
import type { Branch } from '../model/types'

/** Runs a confirmed action and says what happened (the toast key under `toast.*`). */
async function perform({ kind, branch: b }: BranchConfirm) {
  if (kind === 'delete') {
    await branchesApi.remove(b.id)
    return 'deleted'
  }
  if (kind === 'main') {
    await branchesApi.update(b.id, { is_main: true })
    return 'main'
  }
  await branchesApi.update(b.id, { is_active: !b.is_active })
  return b.is_active ? 'off' : 'on'
}

/**
 * Make main / (de)activate / delete a branch, each behind the design's confirmation.
 * Render `dialog` once in the page.
 */
export function useBranchActions(onDeleted?: () => void) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  const write = useBranchWrite(perform)
  const [confirm, setConfirm] = useState<BranchConfirm | null>(null)
  const ask = (kind: BranchConfirm['kind']) => (branch: Branch) =>
    setConfirm({ kind, branch })

  async function run() {
    if (!confirm) return
    try {
      const done = await write.mutateAsync(confirm)
      toast.success(k(`toast.${done}`, { name: confirm.branch.name }))
      if (done === 'deleted') onDeleted?.()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
    setConfirm(null)
  }

  const dialog = (
    <BranchConfirmDialog
      confirm={confirm}
      busy={write.isPending}
      onCancel={() => setConfirm(null)}
      onConfirm={run}
    />
  )
  return {
    askMain: ask('main'),
    askToggle: ask('toggle'),
    askDelete: ask('delete'),
    dialog,
    busy: write.isPending,
  }
}
