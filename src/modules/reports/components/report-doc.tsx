import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { cn } from '@/core/utils/cn'
import { useCellText } from '../hooks/use-cell-text'
import {
  COLUMNS,
  groupsOf,
  type Kpi,
  MODE,
  SEGMENTS,
  widthOf,
} from '../model/report.rules'
import type { ReportKind, ReportRow } from '../model/types'
import { SEGMENT_BG } from './segment'

/** The A4 page that is printed (or saved as PDF): heading, figures, chart, every row, signatures. */
export function ReportDoc({
  kind,
  rows,
  kpis,
  context,
  filterLine,
  summary,
  chart,
}: {
  kind: ReportKind
  rows: ReportRow[]
  kpis: Kpi[]
  context: string
  filterLine: string
  summary: boolean
  chart: boolean
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const user = authStore((s) => s.user)
  const text = useCellText()
  const columns = COLUMNS[kind]
  const groups = groupsOf(kind, rows, 'sector')
  const segs = SEGMENTS[MODE[kind]]
  const max = Math.max(0, ...groups.map((g) => g.total))

  return (
    <article className="print-area mx-auto max-w-[800px] space-y-4 rounded-lg border bg-white p-10 text-neutral-900">
      <div className="text-center">
        <div className="font-bold">{k('preview.nation')}</div>
        <div className="text-sm">{k('preview.motto')}</div>
      </div>
      <div className="text-sm">{k('preview.department')}</div>
      <h2 className="m-0 text-center font-bold text-lg">
        {k(`kindName.${kind}`)}
      </h2>
      <div className="text-center text-sm">{context}</div>
      <div className="text-center text-sm">{filterLine}</div>
      {summary && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          {kpis.map((x) => (
            <div
              key={x.label}
              className="flex justify-between rounded border px-3 py-1.5"
            >
              <span>{k(`kpi.${x.label}`)}</span>
              <strong>{text(x.value, { unit: true })}</strong>
            </div>
          ))}
        </div>
      )}
      {chart && (
        <div className="space-y-1.5 text-xs">
          {groups.map((g) => (
            <div
              key={g.key}
              className="grid grid-cols-[8rem_1fr] items-center gap-2"
            >
              <span>{t(`modules.projects.sector.${g.key}`)}</span>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-neutral-100">
                {segs.map((s, i) => (
                  <div
                    key={s.key}
                    className={cn(
                      SEGMENT_BG[s.tone],
                      'print:[print-color-adjust:exact]'
                    )}
                    style={{ width: `${widthOf(g.parts[i] ?? 0, max)}%` }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <table className="w-full border-collapse border-neutral-900 border-t-2 text-left text-xs [overflow-wrap:anywhere]">
        <thead>
          <tr className="border-neutral-900 border-b">
            <th className="w-[36%] py-1.5">{k('table.business')}</th>
            {columns.map((c) => (
              <th key={c.head} className="py-1.5">
                {k(`col.${c.head}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.project_id} className="border-neutral-200 border-b">
              <td className="py-1">{r.name}</td>
              {columns.map((c) => (
                <td key={c.head} className="py-1 tabular-nums">
                  {text(c.cell(r))}
                </td>
              ))}
            </tr>
          ))}
          <tr className="font-bold">
            <td className="py-1.5">{k('table.totalShort')}</td>
            {columns.map((c) => (
              <td key={c.head} className="py-1.5">
                {text(c.total(rows))}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-10 pt-6 text-center text-sm">
        <div>
          <div>{k('preview.maker')}</div>
          <div className="h-12" />
          <div>{user?.name || user?.username || user?.email || '……………'}</div>
        </div>
        <div>
          <div>{k('preview.head')}</div>
          <div className="h-12" />
          <div>……………………</div>
        </div>
      </div>
    </article>
  )
}
