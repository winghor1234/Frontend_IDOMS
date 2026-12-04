import { cn } from '@/core/utils/cn'

export type KpiTone = 'accent' | 'ink' | 'bad' | 'warn' | 'info'

const TONE: Record<KpiTone, string> = {
  accent: 'text-primary',
  ink: 'text-foreground',
  bad: 'text-red-700 dark:text-red-400',
  warn: 'text-amber-600',
  info: 'text-blue-700 dark:text-blue-400',
}

/** The prototype's `.kpi`: label, a big number and a note; `highlight` = the first, tinted one. */
export function KpiCard({
  label,
  value,
  note,
  tone = 'accent',
  highlight,
}: {
  label: string
  value: React.ReactNode
  note?: string
  tone?: KpiTone
  highlight?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border bg-card px-4 py-3.5 shadow-(--e2)',
        highlight && 'bg-linear-to-b from-(--brand-soft) to-card'
      )}
    >
      <small className="font-medium text-muted-foreground">{label}</small>
      <strong className={cn('font-bold text-2xl tabular-nums', TONE[tone])}>
        {value}
      </strong>
      {note && <span className="text-muted-foreground text-sm">{note}</span>}
    </div>
  )
}
