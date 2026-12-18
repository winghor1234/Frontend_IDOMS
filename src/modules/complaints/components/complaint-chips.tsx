import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Chip, TONE } from '@/modules/common/components/status-chip'
import { dueNote, PRIORITY_TONE, STATUS_CHIP } from '../model/complaint.rules'
import type {
  ComplaintListItem,
  ComplaintPriority,
  ComplaintStatus,
} from '../model/types'

export function StatusChip({ status }: { status: ComplaintStatus }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.status',
  })
  const s = STATUS_CHIP[status]
  return (
    <Chip tone={s.tone} icon={s.icon}>
      {k(status)}
    </Chip>
  )
}

/** Priority as a plain word badge (no icon — it is a level, not a state). */
export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.priority',
  })
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 font-medium text-xs',
        TONE[PRIORITY_TONE[priority]]
      )}
    >
      {k(priority)}
    </span>
  )
}

const TEXT_TONE = {
  bad: 'text-(--tone-bad)',
  warn: 'text-(--tone-warn)',
  muted: 'text-muted-foreground',
} as const

/** "ເຫຼືອ 4 ມື້" / "ເກີນ 3 ມື້" / "ສິ້ນສຸດແລ້ວ". */
export function DueText({
  c,
  className,
}: {
  c: Pick<ComplaintListItem, 'open' | 'late' | 'days_left'>
  className?: string
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.due',
  })
  const d = dueNote(c)
  const tone = d.tone === 'bad' || d.tone === 'warn' ? d.tone : 'muted'
  return (
    <span className={cn('tabular-nums', TEXT_TONE[tone], className)}>
      {k(d.key, { n: d.n })}
    </span>
  )
}
