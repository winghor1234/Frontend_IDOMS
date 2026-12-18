import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { ListPager } from '@/modules/common/components/list-pager'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import { useCellText } from '../hooks/use-cell-text'
import { type Cell, COLUMNS } from '../model/report.rules'
import type { ReportKind, ReportRow } from '../model/types'

export const PAGE_SIZE = 8

const COMPLIANCE_TONE = {
  OK: 'ok',
  PARTIAL: 'warn',
  NON: 'bad',
  WAIT: 'muted',
} as const

/** Badge tone for the last column (status / level / chase count); null = plain text. */
function toneOf(c: Cell): Tone | null {
  if (c.t === 'comp') return COMPLIANCE_TONE[c.v]
  if (c.t === 'level') return c.v ? 'bad' : 'warn'
  if (c.t === 'times') return c.v > 4 ? 'bad' : c.v > 1 ? 'warn' : 'muted'
  return null
}

/** ລາຍລະອຽດ: one line per business, the kind's four columns, a total line counting every page. */
export function ReportTable({
  kind,
  rows,
  page,
  sort,
  onPage,
  onSort,
}: {
  kind: ReportKind
  rows: ReportRow[]
  page: number
  sort?: 'asc' | 'desc'
  onPage: (page: number) => void
  onSort: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const text = useCellText()
  const columns = COLUMNS[kind]
  const shown = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const show = (c: Cell, last: boolean) => {
    const tone = last ? toneOf(c) : null
    return tone ? <Chip tone={tone}>{text(c)}</Chip> : text(c)
  }

  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="flex items-center gap-2 border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">{k('table.details')}</h2>
        <span className="text-muted-foreground text-sm">
          {k('table.found', { count: rows.length })}
        </span>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-4 py-2 font-medium">
                <button
                  type="button"
                  onClick={onSort}
                  aria-label={k('table.sortByName')}
                >
                  {k('table.business')}{' '}
                  {sort === 'asc' ? '▲' : sort === 'desc' ? '▼' : ''}
                </button>
              </th>
              {columns.map((c, i) => (
                <th
                  key={c.head}
                  className={
                    i === 3
                      ? 'px-4 py-2 font-medium'
                      : 'px-4 py-2 text-right font-medium'
                  }
                >
                  {k(`col.${c.head}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.project_id} className="border-t">
                <td className="px-4 py-2">
                  <Link
                    to="/projects/$projectId"
                    params={{ projectId: r.project_id }}
                    className="font-semibold hover:underline"
                  >
                    {r.name}
                  </Link>
                  <span className="block text-muted-foreground text-xs">
                    TIN {r.tin} · {t(`modules.projects.sector.${r.sector}`)} ·{' '}
                    {r.province ?? '—'}
                  </span>
                </td>
                {columns.map((c, i) => (
                  <td
                    key={c.head}
                    className={
                      i === 3
                        ? 'px-4 py-2'
                        : 'px-4 py-2 text-right tabular-nums'
                    }
                  >
                    {show(c.cell(r), i === 3)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t-2 bg-muted/30 font-semibold">
              <td className="px-4 py-2">
                {k('table.total', { count: rows.length })}
              </td>
              {columns.map((c, i) => (
                <td
                  key={c.head}
                  className={
                    i === 3 ? 'px-4 py-2' : 'px-4 py-2 text-right tabular-nums'
                  }
                >
                  {text(c.total(rows))}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <ListPager
        page={page}
        pageSize={PAGE_SIZE}
        shown={shown.length}
        total={rows.length}
        onPage={onPage}
      />
    </section>
  )
}
