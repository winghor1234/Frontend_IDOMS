import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { weightOf } from '../model/audit.rules'
import type { AuditCategory, Criterion } from '../model/types'

/** One category of the library: code, criterion + pass rule, weight, type, state, actions. */
export function CriteriaTable({
  category,
  items,
  canEdit,
  onToggle,
}: {
  category: AuditCategory
  items: Criterion[]
  canEdit: boolean
  onToggle: (c: Criterion) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="flex items-center border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">
          {k(`category.${category}`)}
        </h2>
        <span className="ml-auto text-muted-foreground text-sm">
          {k('weight', { n: weightOf(items.filter((c) => c.is_active)) })}
        </span>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b text-left text-muted-foreground text-xs">
            <tr>
              <th className="px-4 py-2 font-medium">
                {k('criteria.col.code')}
              </th>
              <th className="px-4 py-2 font-medium">
                {k('criteria.col.criterion')}
              </th>
              <th className="px-4 py-2 text-right font-medium">
                {k('criteria.col.weight')}
              </th>
              <th className="px-4 py-2 font-medium">
                {k('criteria.col.kind')}
              </th>
              <th className="px-4 py-2 font-medium">
                {k('criteria.col.state')}
              </th>
              <th className="px-4 py-2 font-medium">
                <span className="sr-only">{k('col.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-b last:border-b-0">
                <td className="px-4 py-3 font-mono">{c.code}</td>
                <td className="px-4 py-3">
                  <span className="block font-medium">{c.name}</span>
                  <small className="text-muted-foreground">{c.pass_if}</small>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {c.weight}
                </td>
                <td className="px-4 py-3">
                  <Chip tone={c.is_mandatory ? 'bad' : 'muted'}>
                    {k(
                      c.is_mandatory ? 'criteria.mandatory' : 'criteria.general'
                    )}
                  </Chip>
                </td>
                <td className="px-4 py-3">
                  <Chip tone={c.is_active ? 'ok' : 'muted'}>
                    {k(c.is_active ? 'criteria.on' : 'criteria.off')}
                  </Chip>
                </td>
                <td className="px-4 py-3 text-right">
                  {canEdit && (
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link
                          to="/audits/criteria/$criterionId"
                          params={{ criterionId: c.id }}
                        >
                          {k('criteria.edit')}
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onToggle(c)}
                      >
                        {k(
                          c.is_active ? 'criteria.turnOff' : 'criteria.turnOn'
                        )}
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
