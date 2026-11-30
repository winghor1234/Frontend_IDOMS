import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'

import type { ActivityItem } from '../model/types'
import { ActivityRow } from './ActivityRow'

/**
 * The feed column: heading, rows, "load more".
 *
 * Arrow keys walk the list with the detail pane following along. This is a surface
 * people scan — reaching for the mouse on every row is what makes scanning it feel like
 * work — and the roving `aria-selected` means a screen reader describes it the same way.
 */
export function ActivityList({
  items,
  total,
  selectedId,
  currentUserId,
  isLoading,
  isFetchingMore,
  hasMore,
  onSelect,
  onLoadMore,
}: {
  items: ActivityItem[]
  total: number
  selectedId: string | undefined
  currentUserId: string | undefined
  isLoading: boolean
  isFetchingMore: boolean
  hasMore: boolean
  onSelect: (id: string) => void
  onLoadMore: () => void
}) {
  const { t } = useTranslation()

  return (
    <div className="border-border/60 lg:border-r">
      <div className="flex items-center justify-between border-border/60 border-b bg-muted/30 px-5 py-2 text-[11.5px] text-muted-foreground">
        <span>{t('modules.activity.list.heading')}</span>
        <span>{t('modules.activity.list.count', { count: total })}</span>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        <div
          role="listbox"
          aria-label={t('modules.activity.list.heading')}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
            const at = items.findIndex((i) => i.id === selectedId)
            const next = e.key === 'ArrowDown' ? at + 1 : at - 1
            const target = items[next < 0 ? 0 : next]
            if (!target) return
            e.preventDefault()
            onSelect(target.id)
          }}
          className={cn(isFetchingMore && 'opacity-70')}
        >
          {items.map((item) => (
            <ActivityRow
              key={item.id}
              item={item}
              selected={item.id === selectedId}
              isYou={Boolean(currentUserId) && item.actor.id === currentUserId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="p-4 text-center">
          <Button
            variant="outline"
            size="sm"
            onClick={onLoadMore}
            disabled={isFetchingMore}
            className="w-48"
          >
            {isFetchingMore
              ? t('modules.activity.list.loading')
              : t('modules.activity.list.loadMore')}
          </Button>
        </div>
      )}
    </div>
  )
}
