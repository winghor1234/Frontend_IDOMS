import { useTranslation } from 'react-i18next'

import { formatDate } from '@/core/utils/date'
import type { PeriodLogEntry } from '../model/types'

/** "ປະຫວັດ" — audit rows of the period and its plan, newest first. */
export function PeriodLog({ rows }: { rows: PeriodLogEntry[] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  if (!rows.length)
    return (
      <p className="m-0 p-4 text-muted-foreground text-sm">
        {k('detail.noLog')}
      </p>
    )
  return (
    <ol className="m-0 list-none space-y-3 p-4">
      {rows.map((r) => (
        <li key={r.id} className="border-l-2 pl-3">
          <b className="block text-sm">
            {k(`log.${r.entity_type}`)} · {k(`log.${r.action}`, r.action)}
          </b>
          <small className="text-muted-foreground">
            {r.actor_name ?? k('detail.system')} · {formatDate(r.created_at)}
          </small>
        </li>
      ))}
    </ol>
  )
}
