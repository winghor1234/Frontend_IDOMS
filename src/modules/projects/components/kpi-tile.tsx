import { cn } from '@/core/utils/cn'

/** The prototype's `.tile` / `.kpi`: a big number over a short label; clickable when `onClick`. */
export function KpiTile({
  value,
  label,
  tone = 'accent',
  active,
  onClick,
}: {
  value: React.ReactNode
  label: string
  tone?: 'accent' | 'bad' | 'info' | 'ink'
  active?: boolean
  onClick?: () => void
}) {
  const color = {
    accent: 'text-primary',
    bad: 'text-red-600 dark:text-red-400',
    info: 'text-blue-600 dark:text-blue-400',
    ink: 'text-foreground',
  }[tone]
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={onClick ? Boolean(active) : undefined}
      className={cn(
        'flex flex-col rounded-xl border bg-card p-4 text-left shadow-xs transition',
        onClick && 'hover:-translate-y-0.5 hover:shadow-sm',
        active && 'border-2 border-primary'
      )}
    >
      <b className={cn('font-bold text-2xl leading-snug tabular-nums', color)}>
        {value}
      </b>
      <span className="text-muted-foreground text-sm">{label}</span>
    </Comp>
  )
}
