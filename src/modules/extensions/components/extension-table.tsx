import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import type { ExtensionListItem } from '../model/types'
import { ExtensionStatusChip } from './extension-status-chip'

/** The request list (design `Per` extensions): business + number + type, amount, dates, status. */
export function ExtensionTable({ rows }: { rows: ExtensionListItem[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions',
  })
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="px-4 py-2 font-medium">{k('col.request')}</th>
            <th className="px-4 py-2 text-right font-medium">
              {k('col.amount')}
            </th>
            <th className="px-4 py-2 font-medium">{k('col.from')}</th>
            <th className="px-4 py-2 font-medium">{k('col.to')}</th>
            <th className="px-4 py-2 font-medium">{k('col.status')}</th>
            <th className="px-4 py-2 font-medium">
              <span className="sr-only">{k('col.open')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.id} className="border-b last:border-b-0">
              <td className="px-4 py-3">
                <Link
                  to="/extensions/$extensionId"
                  params={{ extensionId: x.id }}
                  className="font-medium text-primary"
                >
                  {x.company}
                </Link>
                <small className="block text-muted-foreground">
                  <span className="font-mono">{x.code ?? k('noCode')}</span> ·{' '}
                  {k(`type.${x.type}`)}
                </small>
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums">
                {kip(x.amount)}
              </td>
              <td className="px-4 py-3 tabular-nums">
                {x.from_due_date ? dmy(x.from_due_date) : '—'}
              </td>
              <td className="px-4 py-3 tabular-nums">
                {x.new_due_date ? dmy(x.new_due_date) : '—'}
                {x.extra_days !== null && (
                  <small className="block text-muted-foreground">
                    {k('plusDays', { n: x.extra_days })}
                  </small>
                )}
              </td>
              <td className="px-4 py-3">
                <ExtensionStatusChip tab={x.tab} />
              </td>
              <td className="px-4 py-3 text-right">
                <Button asChild variant="outline" size="sm">
                  <Link
                    to="/extensions/$extensionId"
                    params={{ extensionId: x.id }}
                  >
                    {k('view')}
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
