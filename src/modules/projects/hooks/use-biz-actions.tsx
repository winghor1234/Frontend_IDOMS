import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { useReactivateProject, useSuspendProject } from '../api/queries'
import { SuspendDialog } from '../components/suspend-dialog'

type Target = { id: string; name: string }

/**
 * The row / header actions of a business: open the obligation form for it, switch it
 * off with a reason, switch it back on. `dialog` must be rendered once by the page.
 */
export function useBizActions() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.suspend',
  })
  const navigate = useNavigate()
  const suspend = useSuspendProject()
  const reactivate = useReactivateProject()
  const [target, setTarget] = useState<Target | null>(null)
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))

  // The obligation form (design `Obl` create), with this business already picked.
  const createObligation = (projectId: string) =>
    navigate({ to: '/obligations/new', search: { project: projectId } })

  async function confirmSuspend(reason: string) {
    if (!target) return
    try {
      await suspend.mutateAsync({ id: target.id, reason })
      toast.success(k('done', { name: target.name }))
      setTarget(null)
    } catch (e) {
      fail(e)
    }
  }

  async function turnOn(p: Target) {
    try {
      await reactivate.mutateAsync(p.id)
      toast.success(k('reactivated', { name: p.name }))
    } catch (e) {
      fail(e)
    }
  }

  return {
    createObligation,
    askSuspend: setTarget,
    reactivate: turnOn,
    reactivating: reactivate.isPending,
    dialog: (
      <SuspendDialog
        key={target?.id ?? 'none'}
        name={target?.name ?? null}
        busy={suspend.isPending}
        onCancel={() => setTarget(null)}
        onConfirm={confirmSuspend}
      />
    ),
  }
}
