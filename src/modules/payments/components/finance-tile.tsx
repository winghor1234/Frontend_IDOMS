import { Link, type LinkProps } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/core/utils/cn'

/** A KPI that opens the list behind it (design `Fin` overview `.kpi`). */
export function FinanceTile({
  to,
  search,
  icon: Icon,
  label,
  value,
  note,
  className,
}: {
  to: LinkProps['to']
  search?: LinkProps['search']
  icon: LucideIcon
  label: string
  value: string
  note: string
  className?: string
}) {
  return (
    <Link
      to={to}
      search={search}
      className="flex flex-col rounded-lg border bg-card px-4 py-3.5 text-inherit no-underline transition-colors hover:border-primary"
    >
      <span className="flex items-center gap-1.5 font-medium text-muted-foreground text-sm">
        <Icon aria-hidden className="size-4" />
        {label}
      </span>
      <strong
        className={cn(
          'font-bold text-[28px] tabular-nums leading-tight',
          className
        )}
      >
        {value}
      </strong>
      <span className="text-muted-foreground text-xs">{note}</span>
    </Link>
  )
}
