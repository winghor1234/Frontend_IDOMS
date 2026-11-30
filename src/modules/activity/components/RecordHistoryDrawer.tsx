import { Link } from '@tanstack/react-router'
import { History } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { formatDateTime, formatRelative } from '@/core/utils/date'
import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/components/ui/sheet'
import { Skeleton } from '@/shared/components/ui/skeleton'

import { useRecordHistory } from '../api/queries'
import {
  actorName,
  fieldLabel,
  formatChangeValue,
  primaryChange,
  summaryText,
} from '../model/presenters'

export type RecordHistoryDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Registry key, e.g. `org_currency`. Must match what the recorder wrote. */
  entityType: string
  entityId: string | null | undefined
  /** The record's name, for the drawer title. */
  title?: string | null
}

/**
 * "Who touched this?" answered where the record lives.
 *
 * Almost nobody starts at the Activity page — they start at the rate that looks wrong.
 * Every module table can drop this behind a `History` item in its row menu; it is one
 * component over one endpoint, so every module's records get the same answer in the same
 * shape.
 */
export function RecordHistoryDrawer({
  open,
  onOpenChange,
  entityType,
  entityId,
  title,
}: RecordHistoryDrawerProps) {
  const { t } = useTranslation()
  const { data, isLoading } = useRecordHistory(
    entityType,
    entityId ?? undefined,
    open
  )

  const items = data?.items ?? []

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-border/60 border-b px-5 py-4">
          <SheetTitle className="text-[15px]">
            {t('modules.activity.history.title', {
              record: title ?? t('modules.activity.history.thisRecord'),
            })}
          </SheetTitle>
          <SheetDescription className="text-[12px]">
            {isLoading
              ? t('modules.activity.history.loading')
              : t('modules.activity.history.count', {
                  count: data?.total ?? 0,
                })}
          </SheetDescription>
        </SheetHeader>

        <div className="overflow-y-auto px-5 py-5">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<History className="size-8" aria-hidden />}
              title={t('modules.activity.history.emptyTitle')}
              description={t('modules.activity.history.emptyBody')}
            />
          ) : (
            <ol className="relative space-y-5 border-border border-l pl-5">
              {items.map((item, index) => {
                const change = primaryChange(item.changes)
                return (
                  <li key={item.id} className="relative">
                    <span
                      className={cn(
                        'absolute top-1.5 size-2.5 rounded-full border-2',
                        index === 0
                          ? 'border-primary bg-primary'
                          : 'border-muted-foreground/50 bg-background'
                      )}
                      style={{ left: '-25px' }}
                      aria-hidden
                    />
                    <p className="text-[12.5px] leading-relaxed">
                      {summaryText(t, item, { isYou: false })}
                    </p>
                    {change && (
                      <span className="mt-1.5 inline-flex flex-wrap items-center gap-2 rounded-md border border-border/60 bg-muted/50 px-2 py-1 text-xs">
                        <span className="text-muted-foreground">
                          {fieldLabel(t, change.field)}
                        </span>
                        <span className="text-red-600 line-through decoration-red-500/40 dark:text-red-400">
                          {formatChangeValue(t, change.from)}
                        </span>
                        <span className="text-muted-foreground" aria-hidden>
                          →
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {formatChangeValue(t, change.to)}
                        </span>
                      </span>
                    )}
                    <p
                      className="mt-1 text-[11.5px] text-muted-foreground"
                      title={formatDateTime(item.created_at)}
                    >
                      {formatRelative(item.created_at)} ·{' '}
                      {actorName(t, item.actor)}
                    </p>
                  </li>
                )
              })}
            </ol>
          )}

          {entityId && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="mt-5 w-full text-xs"
            >
              <Link to="/activity" search={{ entity_type: entityType }}>
                {t('modules.activity.history.openInActivity')}
              </Link>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
