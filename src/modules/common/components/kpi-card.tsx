import { cn } from '@/core/utils/cn'

export type KpiTone = 'accent' | 'ink' | 'bad' | 'warn' | 'info'

const TONE: Record<KpiTone, string> = {
  accent: 'text-primary',
  ink: 'text-foreground',
  bad: 'text-(--tone-bad)',
  warn: 'text-(--tone-warn)',
  info: 'text-(--tone-info)',
}

/** The redesign's KPI tile: label, a 28px bold number and a note; flat card, 10px corners.
 *  `highlight` = the first, tinted one. */
/** The big figure of a KPI box. Design R_*: it shrinks with a phone screen (17–28px). */
export const KPI_VALUE =
  'wrap-anywhere font-bold text-[clamp(17px,5vw,28px)] tabular-nums leading-tight md:text-[28px]'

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
        'flex flex-col rounded-lg border bg-card px-4 py-3.5',
        highlight && 'bg-linear-to-b from-(--brand-soft) to-card'
      )}
    >
      <small className="font-medium text-muted-foreground">{label}</small>
      <strong className={cn(KPI_VALUE, TONE[tone])}>{value}</strong>
      {note && <span className="text-muted-foreground text-sm">{note}</span>}
    </div>
  )
}
