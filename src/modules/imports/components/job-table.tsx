import { useTranslation } from 'react-i18next'

import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import type { JobListItem } from '../model/types'
import { ResultChip } from './result-chip'

/** History rows: file, kind, who, imported of total, result, "ເບິ່ງ". */
export function JobTable({
  items,
  onView,
}: {
  items: JobListItem[]
  onView: (job: JobListItem) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-4 py-2 font-medium">{k('historyPage.file')}</th>
            <th className="px-4 py-2 font-medium">{k('historyPage.type')}</th>
            <th className="px-4 py-2 font-medium">{k('historyPage.by')}</th>
            <th className="px-4 py-2 text-right font-medium">
              {k('historyPage.rows')}
            </th>
            <th className="px-4 py-2 font-medium">{k('historyPage.result')}</th>
            <th className="px-4 py-2">
              <span className="sr-only">{k('historyPage.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((j) => (
            <tr key={j.id} className="border-t">
              <td className="px-4 py-2">
                <strong className="block">{j.file_name}</strong>
                <span className="text-muted-foreground text-xs">
                  {j.code} · {dmy(j.imported_at ?? j.created_at)}
                </span>
              </td>
              <td className="px-4 py-2">{k(`type.${j.type}`)}</td>
              <td className="px-4 py-2">{j.created_by ?? '—'}</td>
              <td className="px-4 py-2 text-right tabular-nums">
                {k('rowsOf', { done: j.imported_rows, total: j.total_rows })}
              </td>
              <td className="px-4 py-2">
                <ResultChip result={j.result} />
              </td>
              <td className="px-4 py-2 text-right">
                <Button size="sm" variant="ghost" onClick={() => onView(j)}>
                  {k('historyPage.view')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
