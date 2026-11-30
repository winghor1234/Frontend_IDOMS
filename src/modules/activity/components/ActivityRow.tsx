import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { formatDateTime, formatRelative } from '@/core/utils/date'
import { Badge } from '@/shared/components/ui/badge'
import { deviceIcon, deviceTypeKey } from '@/shared/lib/device-format'

import {
  actionClass,
  actionLabel,
  actorInitials,
  actorTint,
  entityLabel,
  fieldLabel,
  formatChangeValue,
  isNoteworthy,
  primaryChange,
  summaryText,
} from '../model/presenters'
import type { ActivityItem } from '../model/types'

export type ActivityRowProps = {
  item: ActivityItem
  selected: boolean
  isYou: boolean
  onSelect: (id: string) => void
}

/**
 * One change, as a sentence.
 *
 * The four-column table this replaces made the reader assemble the fact themselves from
 * `UPDATE | org_currency | a1b2c3… | somchai@…`. Here the row says
 * "Somchai changed the exchange rate for Thai Baht — 600 → 620", which answers the
 * question that brought them to the page without a click.
 */
export function ActivityRow({
  item,
  selected,
  isYou,
  onSelect,
}: ActivityRowProps) {
  const { t } = useTranslation()
  const change = primaryChange(item.changes)
  const extra = item.changes.length - (change ? 1 : 0)
  const DeviceIcon = deviceIcon(item.device_type)

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      role="option"
      aria-selected={selected}
      className={cn(
        'relative flex w-full gap-3 border-border/60 border-b px-5 py-3.5 text-left transition-colors',
        'hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none',
        selected && 'bg-muted/50'
      )}
    >
      {selected && (
        <span
          className="absolute inset-y-0 left-0 w-0.5 bg-primary"
          aria-hidden
        />
      )}

      {/* Only WARNING/CRITICAL get a marker. If everything is flagged, nothing is. */}
      {isNoteworthy(item.severity) && (
        <span
          role="img"
          aria-label={t('modules.activity.severity.noteworthy')}
          className="mt-3 size-1.5 shrink-0 rounded-full bg-red-500 ring-4 ring-red-500/15"
        />
      )}

      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-full font-medium text-[11px]',
          actorTint(item.actor)
        )}
        aria-hidden
      >
        {actorInitials(item.actor)}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] leading-relaxed">
          {summaryText(t, item, { isYou })}
        </span>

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

        {extra > 0 && (
          <span className="ml-2 text-primary text-xs">
            {t('modules.activity.row.moreChanges', { count: extra })}
          </span>
        )}

        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground">
          {isYou && (
            <Badge
              variant="outline"
              className="h-5 border-transparent bg-violet-500/10 px-2 text-[11px] text-violet-600 dark:text-violet-400"
            >
              {t('modules.activity.actor.you')}
            </Badge>
          )}
          {/* Until now a NAFRI support action was indistinguishable from an owner's. */}
          {item.actor.is_staff && (
            <Badge
              variant="outline"
              className="h-5 border-transparent bg-amber-500/10 px-2 text-[11px] text-amber-600 dark:text-amber-400"
            >
              {t('modules.activity.actor.staff')}
            </Badge>
          )}
          <Badge
            variant="outline"
            className={cn('h-5 px-2 text-[11px]', actionClass(item.action))}
          >
            {actionLabel(t, item.action)}
          </Badge>
          {/* Relative first, exact second: "12 minutes ago" is what a person is
              actually asking, and the clock time settles it when they need proof. */}
          <span title={formatDateTime(item.created_at)}>
            {formatRelative(item.created_at)}
          </span>
          <span aria-hidden>·</span>
          <span>{entityLabel(t, item.entity.type)}</span>
          {item.branch.name && (
            <>
              <span aria-hidden>·</span>
              <span>{item.branch.name}</span>
            </>
          )}
          {/* Silently answers "was this a phone or a desktop?". */}
          {item.device_type && (
            <DeviceIcon
              className="size-3 shrink-0"
              role="img"
              aria-label={t(deviceTypeKey(item.device_type))}
            />
          )}
        </span>
      </span>
    </button>
  )
}
