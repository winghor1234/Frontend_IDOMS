import { useTranslation } from 'react-i18next'

import { pointsOf } from '../model/audit.rules'
import type { AuditItem } from '../model/types'
import { MarkChip } from './verdict-chip'

/** "ເກນ ແລະຜົນ": every criterion with its mark, note and points. */
export function AuditResults({ items }: { items: AuditItem[] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  return (
    <div>
      {items.map((i) => (
        <div
          key={i.id}
          className="flex flex-wrap items-start gap-3 border-b px-4 py-3 last:border-b-0"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{i.name}</span>
            <small className="block text-muted-foreground">
              {i.code} · {k(`category.${i.category}`)} ·{' '}
              {k('weight', { n: i.weight })}
              {i.is_mandatory && ` · ${k('mandatory')}`}
            </small>
            {i.note && <small className="mt-1 block">{i.note}</small>}
          </span>
          <MarkChip mark={i.result} />
          <span className="w-16 text-right font-semibold tabular-nums">
            {pointsOf(i) ?? '—'} / {i.weight}
          </span>
        </div>
      ))}
    </div>
  )
}
