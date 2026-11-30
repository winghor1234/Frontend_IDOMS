import { Link } from '@tanstack/react-router'
import { ExternalLink, ShieldAlert, Undo2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { formatDateTime, formatRelative } from '@/core/utils/date'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'

import {
  actionClass,
  actionLabel,
  entityLabel,
  isNoteworthy,
  summaryText,
} from '../../model/presenters'
import type { ActivityDetail } from '../../model/types'
import { DetailChanges } from './DetailChanges'
import { DetailFromWhere } from './DetailFromWhere'
import { DetailRelated } from './DetailRelated'
import { DetailSession } from './DetailSession'
import { DetailTechnical } from './DetailTechnical'
import { DetailWho } from './DetailWho'

export function ActivityDetailPaneSkeleton() {
  return (
    <div className="space-y-4 p-5">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  )
}

export function ActivityDetailEmpty() {
  const { t } = useTranslation()
  return (
    <div className="p-5">
      <div className="rounded-xl border border-border/60 border-dashed p-6 text-[12.5px] text-muted-foreground leading-relaxed">
        {t('modules.activity.detail.pickOne')}
      </div>
    </div>
  )
}

/**
 * The full record of one change: who, from what device, from where, what changed, and
 * what else changed in the same save — with the engineering fields one disclosure away.
 *
 * Only WARNING/CRITICAL get the severity treatment. A four-colour severity rainbow is
 * how a page starts reading like a log again; if everything is flagged, nothing is.
 */
export function ActivityDetailPane({
  detail,
  isYou,
  onSelect,
}: {
  detail: ActivityDetail
  isYou: boolean
  onSelect: (id: string) => void
}) {
  const { t } = useTranslation()
  const noteworthy = isNoteworthy(detail.severity)
  /**
   * `is_reversible` has been computed by the recorder and shipped on the wire since Activity
   * launched, and rendered nowhere — so "is this gone for good?" was the one question the
   * detail pane held the answer to and did not print.
   *
   * Shown for DELETE only. Every other action defaults the flag to `false`, so badging them
   * all would put "Permanent" on every CREATE — and the surrounding rule in this file is that
   * if everything is flagged, nothing is. On a delete the distinction is real and load-bearing:
   * one is sitting in Trash, the other is not.
   */
  const showRecoverability = detail.action === 'DELETE'

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div
        className={cn(
          'border-border/60 border-b px-5 py-4',
          noteworthy && 'border-l-2 border-l-red-500 bg-red-500/[0.03]'
        )}
      >
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={cn('h-5 px-2 text-[11px]', actionClass(detail.action))}
          >
            {actionLabel(t, detail.action)}
          </Badge>
          {noteworthy && (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-transparent bg-red-500/10 px-2 text-[11px] text-red-600 dark:text-red-400"
            >
              <ShieldAlert className="size-3" aria-hidden />
              {t('modules.activity.severity.noteworthy')}
            </Badge>
          )}
          {showRecoverability && (
            <Badge
              variant="outline"
              className={cn(
                'h-5 gap-1 border-transparent px-2 text-[11px]',
                detail.is_reversible
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'bg-red-500/10 text-red-600 dark:text-red-400'
              )}
            >
              {detail.is_reversible ? (
                <Undo2 className="size-3" aria-hidden />
              ) : (
                <ShieldAlert className="size-3" aria-hidden />
              )}
              {t(
                detail.is_reversible
                  ? 'modules.activity.detail.recoverable'
                  : 'modules.activity.detail.permanent'
              )}
            </Badge>
          )}
          <span
            className="text-[12px] text-muted-foreground"
            title={formatDateTime(detail.created_at)}
          >
            {formatRelative(detail.created_at)}
          </span>
          <span className="flex-1" />
          {detail.entity.url && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 text-xs"
            >
              <Link to={detail.entity.url}>
                {t('modules.activity.detail.openRecord')}
                <ExternalLink className="size-3" aria-hidden />
              </Link>
            </Button>
          )}
        </div>

        {/* The single most reassurance-relevant fact on the page: this was not one of
            your own people. Shown nowhere before this. */}
        {detail.actor.is_staff && (
          <p
            className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-[11.5px] text-amber-700 dark:text-amber-400"
            title={t('modules.activity.actor.staffHint')}
          >
            <ShieldAlert className="size-3" aria-hidden />
            {t('modules.activity.actor.staff')}
          </p>
        )}

        <h3 className="mt-2.5 font-medium text-[15px] leading-snug">
          {summaryText(t, detail, { isYou })}
        </h3>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          {entityLabel(t, detail.entity.type)}
          {detail.entity.label ? ` · ${detail.entity.label}` : ''}
          {detail.branch.name ? ` · ${detail.branch.name}` : ''}
        </p>
      </div>

      <DetailChanges detail={detail} />
      <DetailWho detail={detail} isYou={isYou} />
      <DetailFromWhere detail={detail} />
      <DetailSession detail={detail} />
      <DetailRelated detail={detail} onSelect={onSelect} />
      <DetailTechnical detail={detail} />
    </div>
  )
}
