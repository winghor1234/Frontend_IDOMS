import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import type { EventTone } from '../model/period.rules'

/** Colours of a calendar entry by how close / late it is. */
export const EVENT_TONE: Record<EventTone, string> = {
  done: 'border-(--tone-ok-line) bg-(--tone-ok-bg) text-(--tone-ok)',
  late: 'border-(--tone-bad-line) bg-(--tone-bad-bg) text-(--tone-bad)',
  soon: 'border-(--tone-warn-line) bg-(--tone-warn-bg) text-(--tone-warn)',
  next: 'border-(--tone-accent-line) bg-(--tone-accent-bg) text-(--tone-accent)',
}

const LEGEND: Array<[EventTone, string]> = [
  ['done', 'legendDone'],
  ['late', 'legendLate'],
  ['soon', 'legendSoon'],
  ['next', 'legendPlan'],
]

export function EventLegend() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.cal',
  })
  return (
    <ul className="m-0 flex list-none flex-wrap gap-3 p-0 text-muted-foreground text-xs">
      {LEGEND.map(([tone, key]) => (
        <li key={tone} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn('size-3 rounded-sm border', EVENT_TONE[tone])}
          />
          {k(key)}
        </li>
      ))}
    </ul>
  )
}
