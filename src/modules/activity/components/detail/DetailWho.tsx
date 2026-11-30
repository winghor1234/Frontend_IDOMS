import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { formatDateTime } from '@/core/utils/date'

import { actorInitials, actorName, actorTint } from '../../model/presenters'
import type { ActivityDetail } from '../../model/types'
import { Row, Section } from './detail-primitives'

/**
 * Who made the change, and when and where.
 *
 * The name is a link that filters the feed to that person: "what else did they do" is
 * the first thing anyone asks after reading a row they didn't expect, and `actor_id` is
 * already a supported filter — so the answer is one click, not a re-filter by hand.
 */
export function DetailWho({
  detail,
  isYou,
}: {
  detail: ActivityDetail
  isYou: boolean
}) {
  const { t } = useTranslation()
  const name = isYou
    ? t('modules.activity.actor.you')
    : actorName(t, detail.actor)

  return (
    <Section title={t('modules.activity.detail.whoDidIt')}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-full font-medium text-xs',
            actorTint(detail.actor)
          )}
          aria-hidden
        >
          {actorInitials(detail.actor)}
        </span>
        <div className="min-w-0">
          {detail.actor.id ? (
            <Link
              to="."
              search={(prev) => ({
                ...prev,
                actor_id: detail.actor.id ?? undefined,
                selected: undefined,
              })}
              className="text-[13.5px] hover:text-primary hover:underline"
            >
              {name}
            </Link>
          ) : (
            <p className="text-[13.5px]">{name}</p>
          )}
          <p className="truncate text-[12px] text-muted-foreground">
            {[detail.actor.role, detail.actor.email]
              .filter(Boolean)
              .join(' · ') || t('modules.activity.actor.noDetails')}
          </p>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Row label={t('modules.activity.detail.when')}>
          {formatDateTime(detail.created_at)}
        </Row>
        {/* A null branch is a real answer — the change was org-wide — not a gap. */}
        <Row label={t('modules.activity.detail.where')}>
          {detail.branch.name ?? t('modules.activity.detail.wholeOrganization')}
        </Row>
      </div>
    </Section>
  )
}
