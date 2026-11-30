import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  PlusCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react'

import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'

/**
 * The collapsed header of one review row: everything you need to decide whether to open it.
 *
 * Rows stay collapsed by default because each registers a handful of form fields, and five hundred
 * of those mounted at once is an unusable page. This line is what the operator scans.
 *
 * **It owns no i18n.** Every string arrives as a prop — including the badge label. Five modules
 * word their badges differently (categories interpolates the matched name, products does not), and
 * a shared component that picked one wording would either be wrong for four of them or would drag
 * a sixth translation namespace into the golden master for no gain.
 *
 * The remove button is a SIBLING of the toggle, not nested inside it: a `<button>` cannot contain
 * another button.
 */

export type RowBadgeKind = 'create' | 'update' | 'issues'

export interface RowBadge {
  kind: RowBadgeKind
  label: string
  /** Rendered before the label. Omit for the kind's default. */
  icon?: React.ReactNode
}

export interface ImportRowSummaryProps {
  /** Position in the WHOLE file, not the filtered view — the operator counts rows, not matches. */
  index: number
  title: string
  /** Second line: sheet row, category · price, whatever identifies the record. */
  subtitle?: string
  badge: RowBadge
  /** Sits left of the main badge. Menus' "Will replace options" warning lives here. */
  extraBadge?: RowBadge
  expanded: boolean
  onToggle: () => void
  /** Omit entirely for grids whose rows cannot be removed. */
  onRemove?: () => void
  canRemove?: boolean
  removeLabel?: string
}

const BADGE_VARIANT = {
  create: 'success',
  update: 'info',
  issues: 'destructive',
} as const

const BADGE_ICON = {
  create: PlusCircle,
  update: RefreshCw,
  issues: AlertCircle,
} as const

function RowBadgeChip({ badge }: { badge: RowBadge }) {
  const Icon = BADGE_ICON[badge.kind]
  return (
    <Badge
      variant={BADGE_VARIANT[badge.kind]}
      className="max-w-56 shrink-0 truncate"
    >
      {badge.icon ?? <Icon className="mr-1 h-3 w-3" aria-hidden />}
      {badge.label}
    </Badge>
  )
}

export function ImportRowSummary({
  index,
  title,
  subtitle,
  badge,
  extraBadge,
  expanded,
  onToggle,
  onRemove,
  canRemove = true,
  removeLabel,
}: ImportRowSummaryProps) {
  const Chevron = expanded ? ChevronDown : ChevronRight
  const blocked = badge.kind === 'issues'

  return (
    <div
      className={cn(
        'flex items-center gap-1 rounded-lg border pr-2 transition-colors',
        blocked ? 'border-destructive/40 bg-destructive/5' : 'bg-card'
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
      >
        <Chevron
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden
        />

        <span
          className="size-6 shrink-0 rounded-md bg-muted text-center font-medium text-muted-foreground text-xs leading-6 tabular-nums"
          aria-hidden
        >
          {index + 1}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-sm">{title}</span>
          {subtitle ? (
            <span className="block truncate text-muted-foreground text-xs">
              {subtitle}
            </span>
          ) : null}
        </span>

        {/* Hidden below `sm`: on a phone the main badge already fills the row. */}
        {extraBadge ? (
          <span className="hidden shrink-0 sm:block">
            <RowBadgeChip badge={extraBadge} />
          </span>
        ) : null}
        <RowBadgeChip badge={badge} />
      </button>

      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={removeLabel}
        >
          <Trash2 className="size-4" aria-hidden />
        </Button>
      ) : null}
    </div>
  )
}
