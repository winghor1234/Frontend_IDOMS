import {
  AlertTriangle,
  Award,
  ClipboardCheck,
  Clock,
  Flag,
  type LucideIcon,
  MessageCircle,
  RotateCcw,
  Shield,
  Upload,
  Wallet,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { useTaskText } from '../hooks/use-task-text'
import { slaPct, taskTone } from '../model/dashboard.rules'
import type { DashboardTask, TaskKind } from '../model/types'
import { TaskLink } from './task-link'

const ICON: Record<TaskKind, LucideIcon> = {
  APPROVAL: ClipboardCheck,
  COLLECT: Flag,
  FIX_OBLIGATION: RotateCcw,
  FIX_PROJECT: RotateCcw,
  VERIFY_PAYMENT: Wallet,
  RESUBMIT_PAYMENT: Upload,
  CERTIFICATE: Award,
  AUDIT: Shield,
  COMPLAINT: MessageCircle,
  FAILED_MESSAGES: XCircle,
}

const TEXT = { bad: 'text-(--tone-bad)', warn: 'text-(--tone-warn)' } as const
const FILL = { bad: 'bg-(--tone-bad)', warn: 'bg-(--tone-warn)' } as const

/**
 * One task: icon, title + detail, its deadline and the action. `full` (the "ວຽກຂອງຂ້ອຍ" page)
 * shows the SLA bar and "ຮັບວຽກ"; the dashboard card shows a deadline chip.
 */
export function TaskRow({
  t,
  full,
  onClaim,
  claiming,
}: {
  t: DashboardTask
  full?: boolean
  onClaim?: (t: DashboardTask) => void
  claiming?: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.overview.task',
  })
  const text = useTaskText()(t)
  const tone = taskTone(t)
  const Icon =
    t.bucket === 'over' && t.kind === 'COLLECT' ? AlertTriangle : ICON[t.kind]
  const toneText = tone === 'bad' || tone === 'warn' ? TEXT[tone] : ''
  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <Icon
        aria-hidden
        className={cn('size-5 shrink-0 text-muted-foreground', toneText)}
      />
      <span className="min-w-48 flex-1">
        <span className="block font-medium text-sm">{text.title}</span>
        <small className="block text-muted-foreground">{text.sub}</small>
      </span>
      {full ? (
        <span className="flex w-44 flex-col gap-1">
          <small className={cn('text-muted-foreground', toneText)}>
            {text.slaLong}
          </small>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span
              className={cn(
                'block h-full rounded-full bg-primary',
                (tone === 'bad' || tone === 'warn') && FILL[tone]
              )}
              style={{ width: `${slaPct(t)}%` }}
            />
          </span>
        </span>
      ) : (
        <Chip tone={tone ?? 'muted'} icon={Clock}>
          {text.sla}
        </Chip>
      )}
      {full && t.claimable && onClaim && (
        <Button
          size="sm"
          variant="outline"
          disabled={claiming}
          onClick={() => onClaim(t)}
        >
          {k('claim')}
        </Button>
      )}
      <Button asChild size="sm" variant={full ? 'default' : 'outline'}>
        <TaskLink t={t}>{text.action}</TaskLink>
      </Button>
    </div>
  )
}
