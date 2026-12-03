import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { errorText } from '@/modules/common/api/errors'
import { useDecideObligation } from '@/modules/obligations/api/queries'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import type { ApprovalRequest } from '../model/types'

/** Mirrors the backend `STEP_PERMISSIONS`: which code decides a step, per request type. */
const STEP_PERMISSION: Record<string, { REVIEWER: string; APPROVER: string }> =
  {
    OBLIGATION_ISSUE: {
      REVIEWER: 'obligations.review',
      APPROVER: 'obligations.approve',
    },
    OBJECTION: {
      REVIEWER: 'obligations.review',
      APPROVER: 'obligations.approve',
    },
    ESCALATION: {
      REVIEWER: 'obligations.review',
      APPROVER: 'obligations.approve',
    },
  }

/**
 * Whether the signed-in user may decide the open step — the server enforces the same rules
 * (step permission, not the submitter, not a second step of one request); this only hides
 * buttons that would be refused.
 */
export function useCanDecide(
  request: ApprovalRequest | null | undefined
): boolean {
  return useDecideBlock(request) === null
}

/**
 * Why the signed-in user may NOT decide the open step, or `null` when they may.
 * `'closed'` = nothing to decide (not pending / no open step) — the UI says nothing then.
 */
export type DecideBlock = 'closed' | 'noPermission' | 'ownRequest' | 'otherStep'

export function useDecideBlock(
  request: ApprovalRequest | null | undefined
): DecideBlock | null {
  const userId = authStore((s) => s.user?.id)
  const permissions = authStore((s) => s.permissions)
  return decideBlockFor(request, userId, permissions)
}

/** The rule behind `useDecideBlock`, for lists (the dashboard filters a queue with it). */
export function decideBlockFor(
  request: ApprovalRequest | null | undefined,
  userId: string | undefined,
  permissions: readonly string[]
): DecideBlock | null {
  if (request?.status !== 'PENDING' || !userId) return 'closed'
  const step = request.steps.find((s) => s.step_no === request.current_step)
  if (!step || step.role === 'PROPOSER') return 'closed'
  const needed = STEP_PERMISSION[request.type]?.[step.role]
  if (!needed || !permissions.includes(needed)) return 'noPermission'
  if (request.submitted_by === userId) return 'ownRequest'
  if (
    request.steps.some(
      (s) => s.step_no !== step.step_no && s.decision && s.actor_id === userId
    )
  )
    return 'otherStep'
  return null
}

/** One line explaining why the approve/return buttons are missing (segregation of duties). */
export function DecideBlockNote({ block }: { block: DecideBlock | null }) {
  const { t } = useTranslation()
  if (block === null || block === 'closed') return null
  return (
    <p className="m-0 w-full text-muted-foreground text-xs">
      {t(`modules.approvals.blocked.${block}`)}
    </p>
  )
}

/**
 * Reason input + approve / return of an obligation's open request (prototype approvals card:
 * `.acts` with a reason field). Every request type with a decision is an obligation's.
 */
export function DecisionBox({
  entityId,
  onDecided,
}: {
  entityId: string
  onDecided?: () => void
}) {
  const { t } = useTranslation()
  const [comment, setComment] = useState('')
  const decide = useDecideObligation()

  async function run(decision: 'approve' | 'return') {
    if (decision === 'return' && !comment.trim()) {
      toast.error(t('modules.approvals.reasonRequired'))
      return
    }
    try {
      await decide.mutateAsync({
        id: entityId,
        decision,
        comment: comment.trim() || undefined,
      })
      toast.success(
        decision === 'approve'
          ? t('modules.approvals.approved')
          : t('modules.approvals.returned')
      )
      setComment('')
      onDecided?.()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        className="min-w-[180px] flex-1"
        placeholder={t('modules.approvals.reason')}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <Button disabled={decide.isPending} onClick={() => run('approve')}>
        {decide.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('modules.approvals.approve')}
      </Button>
      <Button
        variant="outline"
        disabled={decide.isPending}
        onClick={() => run('return')}
      >
        {t('modules.approvals.return')}
      </Button>
    </div>
  )
}
