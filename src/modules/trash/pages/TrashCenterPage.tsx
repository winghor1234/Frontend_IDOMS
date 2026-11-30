import { Trash2Icon } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { ErrorState } from '@/shared/components/states/error-state'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { toErrorMessage } from '@/shared/lib/http/error'
import {
  getTrashResource,
  type TrashResource,
  TrashResourceTable,
  useResourceName,
  useTrashSummaryQuery,
} from '@/shared/trash'

/**
 * One resource button in the rail. A component rather than an inline map body because the
 * label needs `useResourceName`, and hooks cannot be called inside a loop.
 */
function ResourceTab({
  resource,
  count,
  selected,
  onSelect,
}: {
  resource: TrashResource
  count: number
  selected: boolean
  onSelect: () => void
}) {
  const name = useResourceName(resource).other
  const Icon = getTrashResource(resource)?.icon

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors',
        selected
          ? 'bg-muted font-medium text-foreground'
          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
      )}
    >
      {Icon ? <Icon className="size-4 shrink-0" /> : null}
      <span className="flex-1 truncate">{name}</span>
      <span className="tabular-nums text-xs">{count}</span>
    </button>
  )
}

/**
 * Trash Center — everything deleted across every soft-deletable resource, in one place.
 *
 * The rail is built from the SERVER's summary rather than from the local registry: the registry
 * is populated by each module's route export, which code-splitting means may never have been
 * imported in this session. The summary is also already filtered to what the caller may see, so
 * a rendered tab can never 403 on click.
 *
 * Resources with nothing in the trash are omitted entirely. A rail of zeroes is a wall
 * of noise on a screen whose entire job is "what did I lose, and where".
 */
export function TrashCenterPage() {
  const { t } = useTranslation()
  const { summary, isLoading, error } = useTrashSummaryQuery()
  const [selected, setSelected] = React.useState<TrashResource | null>(null)

  const items = summary.items
  /**
   * The first resource is selected until the user picks another. Derived rather than written in
   * an effect, so the very first render already has a table instead of a blank frame.
   *
   * The `some` check matters: restoring the last row of a resource drops it from the summary,
   * and a `selected` that is no longer in the rail would leave every tab unhighlighted above an
   * empty table. Falling back to the first live resource keeps the screen coherent.
   */
  const active =
    (selected && items.some((i) => i.resource === selected)
      ? selected
      : null) ??
    items[0]?.resource ??
    null

  if (error) {
    // `String(error)` on a raw API error object printed "[object Object]" instead
    // of the backend's actual reason — route through the same ApiError-aware
    // extraction every other error surface uses.
    return (
      <div className="p-4 md:p-6">
        <ErrorState message={toErrorMessage(error)} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <PageHeader
        icon={<Trash2Icon />}
        eyebrow={t('trash.title')}
        title={t('trash.center.title')}
        description={t('trash.center.description', {
          days: summary.retention_days,
        })}
      />

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : active === null ? (
        <EmptyState
          icon={<Trash2Icon className="size-8" />}
          title={t('trash.empty.title')}
          description={t('trash.empty.description')}
        />
      ) : (
        <div className="grid gap-6 2xl:grid-cols-[220px_minmax(0,1fr)]">
          {/*
            The rail only moves beside the table at 2xl. The trash table needs ~960px
            for its six columns; taking 220px away at lg left it scrolling sideways inside its
            own container at every width below that, laptops included.
          */}
          <nav
            aria-label={t('trash.center.resourceNav')}
            className="flex gap-1 overflow-x-auto 2xl:flex-col 2xl:overflow-visible"
          >
            {items.map((item) => (
              <div key={item.resource} className="min-w-36 2xl:min-w-0">
                <ResourceTab
                  resource={item.resource}
                  count={item.count}
                  selected={item.resource === active}
                  onSelect={() => setSelected(item.resource)}
                />
              </div>
            ))}
          </nav>

          {/* `key` remounts the table on every tab switch, which is what resets its page,
              search box and pending purge selection to the new resource. */}
          <TrashResourceTable key={active} resource={active} />
        </div>
      )}
    </div>
  )
}
