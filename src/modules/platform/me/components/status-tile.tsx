import type { ReactNode } from 'react'

import { cn } from '@/core/utils/cn'

export type StatusTone = 'good' | 'warn' | 'danger' | 'neutral'

const TILE_TONE: Record<StatusTone, string> = {
  good: 'bg-success/10 text-success',
  warn: 'bg-warning/10 text-warning',
  danger: 'bg-destructive/10 text-destructive',
  neutral: 'bg-primary/10 text-primary',
}

/**
 * A compact status-forward tile for the account Overview: a toned icon, an eyebrow
 * label, a headline value and a short hint. Renders as a button when `onClick` is
 * given (it lifts on hover via `.interactive`), otherwise a plain panel.
 */
export function StatusTile({
  icon,
  label,
  value,
  hint,
  tone = 'neutral',
  onClick,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: StatusTone
  onClick?: () => void
}) {
  const inner = (
    <>
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg [&>svg]:size-[1.05rem]',
          TILE_TONE[tone]
        )}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0 space-y-0.5">
        <p className="text-eyebrow">{label}</p>
        <p className="truncate font-semibold text-sm tracking-tight">{value}</p>
        {hint && (
          <p className="truncate text-muted-foreground text-xs">{hint}</p>
        )}
      </div>
    </>
  )

  const base = 'surface flex items-start gap-3 p-4 text-left'

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(base, 'interactive w-full cursor-pointer')}
      >
        {inner}
      </button>
    )
  }
  return <div className={base}>{inner}</div>
}
