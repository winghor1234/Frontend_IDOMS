import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import type { Sla } from '../model/queue.rules'

const BAR = {
  late: 'bg-(--tone-bad)',
  today: 'bg-(--tone-warn)',
  ok: 'bg-primary',
}
const TEXT = {
  late: 'text-(--tone-bad)',
  today: 'text-(--tone-warn)',
  ok: 'text-muted-foreground',
}

/** "ເຫຼືອ N ມື້" / "ຄົບກຳນົດມື້ນີ້" / "ເກີນກຳນົດ N ມື້", as a word. */
export function useSlaText() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.sla',
  })
  return (sla: Sla) =>
    sla.bucket === 'late'
      ? k('late', { count: -sla.left })
      : sla.bucket === 'today'
        ? k('today')
        : k('left', { count: sla.left })
}

/** The design's waiting-time bar: share of the step's days already used + the word. */
export function SlaBar({ sla }: { sla: Sla | null }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.sla',
  })
  const text = useSlaText()
  if (!sla)
    return <span className="text-muted-foreground text-sm">{k('none')}</span>
  return (
    <div className="min-w-28 space-y-1">
      <div
        role="progressbar"
        aria-label={k('used')}
        aria-valuenow={sla.pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn('h-full rounded-full', BAR[sla.bucket])}
          style={{ width: `${sla.pct}%` }}
        />
      </div>
      <small className={cn('block font-medium', TEXT[sla.bucket])}>
        {text(sla)}
      </small>
    </div>
  )
}
