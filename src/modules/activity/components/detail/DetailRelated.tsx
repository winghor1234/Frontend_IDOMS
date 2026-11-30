import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'

import {
  actionClass,
  actionLabel,
  entityLabel,
  summaryText,
} from '../../model/presenters'
import type { ActivityDetail } from '../../model/types'
import { Section } from './detail-primitives'

/**
 * Everything else recorded in the same request — "what else did that save touch".
 *
 * Each item selects itself when clicked. As a plain grey list it looked like a footnote;
 * a save that quietly changed four other records is exactly the thing someone opens this
 * page to find, so the entries read as rows and behave as rows.
 */
export function DetailRelated({
  detail,
  onSelect,
}: {
  detail: ActivityDetail
  onSelect: (id: string) => void
}) {
  const { t } = useTranslation()
  if (detail.related_in_request.length === 0) return null

  return (
    <Section title={t('modules.activity.detail.sameSave')}>
      <ul className="space-y-1">
        {detail.related_in_request.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onSelect(r.id)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors hover:bg-muted/60"
            >
              <Badge
                variant="outline"
                className={cn(
                  'h-5 shrink-0 px-2 text-[11px]',
                  actionClass(r.action)
                )}
              >
                {actionLabel(t, r.action)}
              </Badge>
              <span className="min-w-0 flex-1 truncate">
                {summaryText(t, r, { isYou: false })}
              </span>
              <span className="shrink-0 text-[11.5px] text-muted-foreground">
                {entityLabel(t, r.entity.type)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  )
}
