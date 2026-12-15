import { cn } from '@/core/utils/cn'
import type { PeriodStatus } from '../model/types'

/** The thin progress bar under "ຊຳລະແລ້ວ". */
export function PaidBar({
  pct,
  status,
  label,
}: {
  pct: number
  status: PeriodStatus
  label: string
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className={cn(
          'h-full bg-primary',
          status === 'overdue' && 'bg-(--tone-warn)',
          status === 'closed' && 'bg-(--tone-ok)'
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
