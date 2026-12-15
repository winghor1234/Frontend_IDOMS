import { useTranslation } from 'react-i18next'

import { formatDate } from '@/core/utils/date'
import type { ExtensionDetail } from '../model/types'

/** ປະຫວັດ: recorded → sent → decided, oldest first. */
export function ExtensionLog({ x }: { x: ExtensionDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.log',
  })
  const rows = [
    {
      at: x.created_at,
      text: k('created', { name: x.created_by?.name ?? '—' }),
    },
    x.submitted_at && { at: x.submitted_at, text: k('submitted') },
    x.decided_at && {
      at: x.decided_at,
      text: k(x.status, { name: x.decided_by?.name ?? '—' }),
    },
  ].filter((r): r is { at: string; text: string } => Boolean(r))
  return (
    <ul className="m-0 list-none space-y-2 p-0 text-sm">
      {rows.map((r) => (
        <li key={`${r.at}-${r.text}`} className="flex gap-3">
          <span className="w-24 shrink-0 text-muted-foreground tabular-nums">
            {formatDate(r.at)}
          </span>
          <span>{r.text}</span>
        </li>
      ))}
    </ul>
  )
}
