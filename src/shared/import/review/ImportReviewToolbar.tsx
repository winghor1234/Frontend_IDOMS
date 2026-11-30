import { AlertTriangle, ArrowDown, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

export type ReviewFilter = 'all' | 'create' | 'update' | 'issues'

export interface ReviewCounts {
  all: number
  create: number
  update: number
  issues: number
}

export interface ImportReviewToolbarProps {
  filter: ReviewFilter
  onFilterChange: (filter: ReviewFilter) => void
  search: string
  onSearchChange: (search: string) => void
  counts: ReviewCounts
  shown: number
  onNextIssue: () => void
  /** Overrides the generic "Search rows…" when a module can say what it searches by. */
  searchPlaceholder?: string
}

/**
 * Filters, search, and the error navigator.
 *
 * Three hundred rows with three bad ones is the normal case, and scrolling for them is the part that
 * makes people give up. "Needs attention" plus a Next-issue button turns that into two clicks.
 *
 * The counts are always the WHOLE file's, never the filtered view's — a chip that reported its own
 * filtered count would read "0 needs attention" the moment you selected it.
 */
export function ImportReviewToolbar({
  filter,
  onFilterChange,
  search,
  onSearchChange,
  counts,
  shown,
  onNextIssue,
  searchPlaceholder,
}: ImportReviewToolbarProps) {
  const { t } = useTranslation()

  const chips: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'all', label: t('import.filters.all'), count: counts.all },
    {
      id: 'create',
      label: t('import.filters.willCreate'),
      count: counts.create,
    },
    {
      id: 'update',
      label: t('import.filters.willUpdate'),
      count: counts.update,
    },
    {
      id: 'issues',
      label: t('import.filters.needsAttention'),
      count: counts.issues,
    },
  ]

  return (
    <div className="sticky top-0 z-10 space-y-3 border-b bg-background/95 py-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => (
          <Button
            key={chip.id}
            type="button"
            size="sm"
            variant={filter === chip.id ? 'default' : 'outline'}
            onClick={() => onFilterChange(chip.id)}
            aria-pressed={filter === chip.id}
          >
            {chip.label}
            <Badge
              variant={
                chip.id === 'issues' && chip.count > 0 ? 'destructive' : 'muted'
              }
              className="ml-2"
            >
              {chip.count}
            </Badge>
          </Button>
        ))}

        {counts.issues > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onNextIssue}
            className="ml-auto text-destructive"
          >
            <AlertTriangle className="mr-2 h-4 w-4" aria-hidden />
            {t('import.filters.nextIssue')}
            <ArrowDown className="ml-1 h-4 w-4" aria-hidden />
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search
            className="-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder ?? t('import.filters.search')}
            className="pl-9"
          />
        </div>
        <p
          className={cn(
            'text-muted-foreground text-sm tabular-nums',
            shown === 0 && 'text-destructive'
          )}
        >
          {t('import.filters.showing', { shown, total: counts.all })}
        </p>
      </div>
    </div>
  )
}
