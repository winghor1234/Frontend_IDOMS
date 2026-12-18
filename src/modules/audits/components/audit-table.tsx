import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import type { AuditListItem } from '../model/types'
import { VerdictChip } from './verdict-chip'

/** ລາຍການກວດສອບ: business, type, lead, visit date, score, verdict, assess / view. */
export function AuditTable({
  rows,
  canManage,
}: {
  rows: AuditListItem[]
  canManage: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="px-4 py-2 font-medium">{k('col.business')}</th>
            <th className="px-4 py-2 font-medium">{k('col.type')}</th>
            <th className="px-4 py-2 font-medium">{k('col.lead')}</th>
            <th className="px-4 py-2 font-medium">{k('col.visit')}</th>
            <th className="px-4 py-2 text-right font-medium">
              {k('col.score')}
            </th>
            <th className="px-4 py-2 font-medium">{k('col.result')}</th>
            <th className="px-4 py-2 font-medium">
              <span className="sr-only">{k('col.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className="border-b last:border-b-0">
              <td className="px-4 py-3">
                <Link
                  to="/audits/$auditId"
                  params={{ auditId: a.id }}
                  className="font-medium text-primary"
                >
                  {a.business.name}
                </Link>
                <small className="block text-muted-foreground">
                  <span className="font-mono">{a.code}</span>
                  {a.business.province && ` · ${a.business.province}`}
                </small>
              </td>
              <td className="px-4 py-3">{k(`type.${a.type}`)}</td>
              <td className="px-4 py-3">{a.lead?.name ?? '—'}</td>
              <td className="px-4 py-3 tabular-nums">{dmy(a.visit_date)}</td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums">
                {a.score === null ? '—' : `${a.score}%`}
              </td>
              <td className="px-4 py-3">
                <VerdictChip tab={a.tab} />
              </td>
              <td className="px-4 py-3 text-right">
                {a.tab === 'WAIT' && canManage ? (
                  <Button asChild size="sm">
                    <Link
                      to="/audits/$auditId/assess"
                      params={{ auditId: a.id }}
                    >
                      {k('assessBtn')}
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/audits/$auditId" params={{ auditId: a.id }}>
                      {k('view')}
                    </Link>
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
