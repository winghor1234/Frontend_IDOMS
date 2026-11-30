import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { formatDateTime, formatRelative } from '@/core/utils/date'
import { Badge } from '@/shared/components/ui/badge'
import { loginMethodLabelKey } from '@/shared/lib/device-format'

import type { ActivityDetail } from '../../model/types'
import { Row, Section } from './detail-primitives'

/**
 * Which sign-in this change belongs to, and the way into the rest of it.
 *
 * "Everything else from this sign-in" is a plain `?session_id=` on the same list — same
 * cursor, same facets, same branch-scope clamp — rather than a bespoke endpoint. That
 * keeps the scope logic in exactly one place (`buildActivityWhere`), which is the bug
 * class it exists to prevent, and makes the view a link someone can paste to a colleague.
 */
export function DetailSession({ detail }: { detail: ActivityDetail }) {
  const { t } = useTranslation()
  const session = detail.session
  // Omitted entirely for SYSTEM rows, API keys and failed sign-ins — there is no
  // sign-in to describe, and an empty card is worse than no card.
  if (!session) return null

  const methodKey = loginMethodLabelKey(session.login_method)
  const method = methodKey
    ? t(methodKey, { defaultValue: session.login_method ?? '' })
    : null

  return (
    <Section title={t('modules.activity.detail.session')}>
      {session.is_current && (
        <Badge
          variant="outline"
          className="mb-3 h-5 border-transparent bg-violet-500/10 px-2 text-[11px] text-violet-600 dark:text-violet-400"
        >
          {t('modules.activity.detail.thisIsYouNow')}
        </Badge>
      )}
      <div className="space-y-2">
        {method && (
          <Row label={t('modules.activity.detail.signedInWith')}>{method}</Row>
        )}
        <Row label={t('modules.activity.detail.signedInAt')}>
          <span title={formatDateTime(session.started_at)}>
            {formatRelative(session.started_at)}
          </span>
        </Row>
        <Row label={t('modules.activity.detail.changesInSession')}>
          {t('modules.activity.detail.changeCount', {
            count: session.event_count,
          })}
        </Row>
      </div>
      <Link
        to="."
        search={(prev) => ({
          ...prev,
          session_id: session.id,
          selected: undefined,
        })}
        className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] text-primary hover:underline"
      >
        {t('modules.activity.detail.seeWholeSession')}
        <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </Section>
  )
}
