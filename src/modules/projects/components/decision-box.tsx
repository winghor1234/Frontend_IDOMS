import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { errorText, useDecideProject } from '../api/queries'
import type { ApprovalRequest } from '../model/types'

const STEP_PERMISSION = {
  REVIEWER: 'projects.review',
  APPROVER: 'projects.approve',
} as const

/**
 * Whether the signed-in user may decide the open step — the server enforces the same rules
 * (step permission, not the submitter, not a second step of one request); this only hides
 * buttons that would be refused.
 */
export function useCanDecide(
  request: ApprovalRequest | null | undefined
): boolean {
  const userId = authStore((s) => s.user?.id)
  const permissions = authStore((s) => s.permissions)
  if (request?.status !== 'PENDING' || !userId) return false
  const step = request.steps.find((s) => s.step_no === request.current_step)
  if (!step || step.role === 'PROPOSER') return false
  if (!permissions.includes(STEP_PERMISSION[step.role])) return false
  if (request.submitted_by === userId) return false
  return !request.steps.some(
    (s) => s.step_no !== step.step_no && s.decision && s.actor_id === userId
  )
}

/** Reason input + approve / return (prototype approvals card: `.acts` with a reason field). */
export function DecisionBox({
  projectId,
  onDecided,
}: {
  projectId: string
  onDecided?: () => void
}) {
  const { t } = useTranslation()
  const [comment, setComment] = useState('')
  const decide = useDecideProject()

  async function run(decision: 'approve' | 'return') {
    if (decision === 'return' && !comment.trim()) {
      toast.error(t('modules.projects.approval.reasonRequired'))
      return
    }
    try {
      await decide.mutateAsync({
        id: projectId,
        decision,
        comment: comment.trim() || undefined,
      })
      toast.success(
        decision === 'approve'
          ? t('modules.projects.approval.approved')
          : t('modules.projects.approval.returned')
      )
      setComment('')
      onDecided?.()
    } catch (e) {
      toast.error(errorText(e, t('modules.projects.common.loadError')))
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        className="min-w-[180px] flex-1"
        placeholder={t('modules.projects.approval.reason')}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <Button disabled={decide.isPending} onClick={() => run('approve')}>
        {decide.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('modules.projects.approval.approve')}
      </Button>
      <Button
        variant="outline"
        disabled={decide.isPending}
        onClick={() => run('return')}
      >
        {t('modules.projects.approval.return')}
      </Button>
    </div>
  )
}
