import type * as React from 'react'

import { cn } from '@/core/utils/cn'
import { Card } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'

/**
 * Modern KPI / stat tile used across the admin dashboards.
 *
 * One consistent treatment: muted label, an icon in a soft tinted chip, and a
 * number-forward value (large, tracking-tight, tabular figures). `accent` tints
 * the icon chip + value with a semantic colour. Replaces the per-resource
 * hand-rolled stat cards so the look stays identical everywhere.
 */
export type StatAccent =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'

const ACCENT_CHIP: Record<StatAccent, string> = {
  default: 'bg-muted text-muted-foreground',
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/15 text-warning-foreground dark:text-warning',
  danger: 'bg-destructive/10 text-destructive',
  info: 'bg-info/12 text-info',
}

const ACCENT_VALUE: Record<StatAccent, string> = {
  default: 'text-foreground',
  primary: 'text-foreground',
  success: 'text-success',
  warning: 'text-foreground',
  danger: 'text-destructive',
  info: 'text-foreground',
}

/** Brand ring applied to the selected card in a clickable filter row. */
const ACTIVE_RING = 'border-primary ring-1 ring-primary/40'

export type StatCardProps = {
  label: string
  value: React.ReactNode
  icon?: React.ReactNode
  accent?: StatAccent
  /** Optional secondary line under the value (delta, unit, hint). */
  hint?: React.ReactNode
  isLoading?: boolean
  className?: string
  /** When provided, the card renders as a filter button. */
  onSelect?: () => void
  /** Applies the primary active ring (the selected filter). */
  active?: boolean
  /** Accessible label for the button form (e.g. "Filter by pending"). */
  selectLabel?: string
}

export function StatCard({
  label,
  value,
  icon,
  accent = 'default',
  hint,
  isLoading,
  className,
  onSelect,
  active,
  selectLabel,
}: StatCardProps) {
  const card = (
    <Card className={cn('gap-0 py-0', active && ACTIVE_RING, className)}>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 space-y-2">
          {/* Wraps rather than truncates: in a two-up grid on a phone these tiles are
              ~160px wide, and "Delivery platfo…" tells an operator less than two lines do. */}
          <p className="line-clamp-2 break-words font-medium text-muted-foreground text-sm">
            {label}
          </p>
          {isLoading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <p
              className={cn(
                'tnum font-semibold text-3xl/none tracking-tight',
                ACCENT_VALUE[accent]
              )}
            >
              {value}
            </p>
          )}
          {hint != null && !isLoading ? (
            <div className="line-clamp-2 text-muted-foreground text-xs">
              {hint}
            </div>
          ) : null}
        </div>
        {icon ? (
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg [&>svg]:size-[18px]',
              ACCENT_CHIP[accent]
            )}
            aria-hidden
          >
            {icon}
          </span>
        ) : null}
      </div>
    </Card>
  )

  if (!onSelect) return card

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      aria-label={selectLabel}
      className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {card}
    </button>
  )
}

/** Responsive grid wrapper for a row of StatCards. */
export function StatCardGrid({
  className,
  mobileCols,
  ...props
}: React.ComponentProps<'div'> & {
  /** Columns below `sm`. Omitted keeps the existing single-column stack. */
  mobileCols?: 2
}) {
  return (
    <div
      className={cn(
        'grid gap-3 sm:grid-cols-2 lg:grid-cols-4',
        mobileCols === 2 && 'grid-cols-2',
        className
      )}
      {...props}
    />
  )
}
