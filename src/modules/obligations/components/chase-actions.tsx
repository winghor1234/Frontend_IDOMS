import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { ReasonDialog } from '@/modules/common/components/reason-dialog'
import { Button } from '@/shared/components/ui/button'
import { useObligationAction } from '../api/queries'
import { canEscalate, canFollowUp } from '../model/follow-up.rules'
import type { ObligationListItem } from '../model/types'
import { FollowUpDialog } from './follow-up-dialog'

/**
 * The chase buttons of the detail's next step and each track row: "ບັນທຶກການຕິດຕາມ" and
 * "ຂໍທວງຂັ້ນສູງ" (with a reason for the approvers). Hidden without `obligations.manage`.
 */
export function ChaseActions({
  o,
  requestOpen = false,
  size,
}: {
  o: ObligationListItem
  /** Another approval request already waits (the list rows don't know; the server checks). */
  requestOpen?: boolean
  size?: 'sm'
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations',
  })
  const canManage = useCan('obligations.manage')
  const act = useObligationAction(o.id)
  const [following, setFollowing] = useState(false)
  const [escalating, setEscalating] = useState(false)

  if (!canManage || !canFollowUp(o.status)) return null

  async function escalate(reason: string) {
    try {
      await act.mutateAsync({ kind: 'escalate', reason })
      toast.success(k('action.done'))
      setEscalating(false)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      <Button size={size} onClick={() => setFollowing(true)}>
        {k('followUp.button')}
      </Button>
      {canEscalate(o.status, requestOpen) && (
        <Button
          size={size}
          variant="outline"
          onClick={() => setEscalating(true)}
        >
          {k('escalate.button')}
        </Button>
      )}
      <FollowUpDialog
        o={o}
        open={following}
        onClose={() => setFollowing(false)}
      />
      <ReasonDialog
        open={escalating}
        title={k('escalate.title')}
        text={k('escalate.text', { company: o.company.name })}
        label={k('escalate.reason')}
        confirm={k('escalate.confirm')}
        busy={act.isPending}
        onCancel={() => setEscalating(false)}
        onConfirm={escalate}
      />
    </>
  )
}
