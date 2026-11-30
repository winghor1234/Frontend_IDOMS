import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

import { cn } from '@/core/utils/cn'

/**
 * Period-over-period delta pill for KPIs. The arrow always follows the number; only the COLOUR
 * follows the meaning. `invert` flips the colour semantics for metrics where up is bad (failures,
 * errors) so a rising bad number doesn't read as green. Takes a signed percentage that is already
 * rounded for display.
 */
export interface KpiDeltaProps {
  /** Signed percentage change vs the prior equal-length period. */
  pct: number
  /** Trailing label, already translated (e.g. "vs prior period"). Pass `''` to omit. */
  label: string
  /** Flip colour semantics for metrics where a rise is bad. */
  invert?: boolean
  className?: string
}

export function KpiDelta({
  pct,
  label,
  invert = false,
  className,
}: KpiDeltaProps) {
  const suffix = label

  if (pct === 0) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-0.5 text-muted-foreground',
          className
        )}
      >
        <Minus className="size-3 shrink-0" aria-hidden />
        <span className="tnum">0%</span>
        {suffix ? (
          <span className="text-muted-foreground">{suffix}</span>
        ) : null}
      </span>
    )
  }

  const up = pct > 0
  const good = invert ? !up : up
  const Icon = up ? ArrowUpRight : ArrowDownRight

  return (
    <span
      className={cn('inline-flex items-center gap-0.5 font-medium', className)}
    >
      <Icon
        className={cn(
          'size-3 shrink-0',
          good ? 'text-success' : 'text-destructive'
        )}
        aria-hidden
      />
      <span className={cn('tnum', good ? 'text-success' : 'text-destructive')}>
        {up ? '+' : ''}
        {pct}%
      </span>
      {suffix ? <span className="text-muted-foreground">{suffix}</span> : null}
    </span>
  )
}
