import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { formatDate } from '@/core/utils/date'
import type { ApprovalRequest } from '../model/types'
import { DecisionChip } from './decision-chip'

/**
 * The approval chain of one request as a timeline (`.tl`): workflow steps show their stage name,
 * built-in steps their role and department; the open step shows its deadline.
 */
export function ApprovalTimeline({ request }: { request: ApprovalRequest }) {
  const { t } = useTranslation()
  return (
    <ul className="m-0 list-none p-0">
      {request.steps.map((s) => {
        const open =
          request.status === 'PENDING' && s.step_no === request.current_step
        return (
          <li
            key={s.step_no}
            className="relative ml-1.5 border-l-2 pb-4 pl-5 last:pb-0"
          >
            <span
              className={cn(
                'absolute top-1.5 -left-[6px] h-2.5 w-2.5 rounded-full',
                s.decision === 'APPROVED'
                  ? 'bg-primary'
                  : s.decision
                    ? 'bg-red-500'
                    : open
                      ? 'bg-blue-500'
                      : 'bg-border'
              )}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">
                {s.step_no}. {s.name ?? t(`modules.approvals.role.${s.role}`)}
              </span>
              {s.department && (
                <span className="text-muted-foreground text-sm">
                  · {t(`modules.approvals.dept.${s.department}`)}
                </span>
              )}
              {s.decision ? (
                <DecisionChip status={s.decision} />
              ) : (
                <span
                  className={cn(
                    'text-sm',
                    open ? 'text-blue-600' : 'text-muted-foreground'
                  )}
                >
                  {t('modules.approvals.decision.waiting')}
                </span>
              )}
            </div>
            {s.actor_name && (
              <small className="block text-muted-foreground">
                {s.actor_name}
              </small>
            )}
            {open && s.assignee_names.length > 0 && (
              <small className="block text-muted-foreground">
                {s.assignee_names.join(', ')}
              </small>
            )}
            {s.comment && <p className="m-0 text-sm">“{s.comment}”</p>}
            {open && s.due_at && (
              <small className="block text-muted-foreground">
                {t('modules.approvals.due', { date: formatDate(s.due_at) })}
              </small>
            )}
            {s.decided_at && (
              <small className="block text-muted-foreground">
                {formatDate(s.decided_at)}
              </small>
            )}
          </li>
        )
      })}
    </ul>
  )
}
