import { useTranslation } from 'react-i18next'

import { Card, Meter } from '@/modules/common/components/panel'
import { barPct, OUTCOME_COLOR } from '../model/complaint.rules'
import type { ComplaintReport, Figures } from '../model/types'

/** "2026-12" → "12/26". */
const monthLabel = (ym: string) => `${ym.slice(5, 7)}/${ym.slice(2, 4)}`
export const pctText = (n: number | null) => (n === null ? '—' : `${n}%`)
export const daysText = (n: number | null) => (n === null ? '—' : String(n))

/** Received vs resolved, one pair of bars per month (last 6 months). */
export function FlowCard({ r }: { r: ComplaintReport }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.report',
  })
  const max = Math.max(0, ...r.months.flatMap((m) => [m.received, m.done]))
  return (
    <Card
      title={k('flow')}
      side={
        <span className="flex gap-3 text-muted-foreground text-xs">
          <Legend className="bg-primary/40" label={k('legendIn')} />
          <Legend className="bg-primary" label={k('legendOut')} />
        </span>
      }
    >
      <div className="flex h-44 items-end gap-3">
        {r.months.map((m) => (
          <div
            key={m.month}
            role="img"
            aria-label={k('flowAria', {
              month: monthLabel(m.month),
              received: m.received,
              done: m.done,
            })}
            className="flex h-full flex-1 flex-col items-center gap-1"
          >
            <div className="flex w-full flex-1 items-end justify-center gap-1">
              <Bar pct={barPct(m.received, max)} className="bg-primary/40" />
              <Bar pct={barPct(m.done, max)} className="bg-primary" />
            </div>
            <small className="text-muted-foreground tabular-nums">
              {monthLabel(m.month)}
            </small>
          </div>
        ))}
      </div>
    </Card>
  )
}

function Bar({ pct, className }: { pct: number; className: string }) {
  return (
    <span
      className={`w-4 rounded-t ${className}`}
      style={{ height: `${Math.max(pct, 2)}%` }}
    />
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`size-2.5 rounded-sm ${className}`} />
      {label}
    </span>
  )
}

/** ຜົນການແກ້ໄຂ: a bar per outcome. */
export function OutcomesCard({ r }: { r: ComplaintReport }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const max = Math.max(0, ...r.outcomes.map((o) => o.count))
  return (
    <Card title={k('report.outcomes')}>
      <div className="space-y-2.5">
        {r.outcomes.map((o) => (
          <div key={o.outcome} className="flex items-center gap-3 text-sm">
            <span className="w-40 shrink-0">{k(`outcome.${o.outcome}`)}</span>
            <Meter
              pct={barPct(o.count, max)}
              className={OUTCOME_COLOR[o.outcome]}
            />
            <b className="w-8 text-right tabular-nums">{o.count}</b>
          </div>
        ))}
      </div>
    </Card>
  )
}

/** ຕາມປະເພດ: figures per category plus the total row. */
export function CategoryTable({ r }: { r: ComplaintReport }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const cells = (f: Figures) => (
    <>
      <td className="px-3 py-2 text-right tabular-nums">{f.received}</td>
      <td className="px-3 py-2 text-right tabular-nums">{f.done}</td>
      <td className="px-3 py-2 text-right tabular-nums">
        {pctText(f.on_time_pct)}
      </td>
      <td className="px-3 py-2 text-right tabular-nums">
        {daysText(f.avg_days)}
      </td>
    </>
  )
  return (
    <Card title={k('report.byCategory')}>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th className="px-3 py-2 text-left font-medium">
                {k('report.colCategory')}
              </th>
              <th className="px-3 py-2 text-right font-medium">
                {k('report.colReceived')}
              </th>
              <th className="px-3 py-2 text-right font-medium">
                {k('report.colDone')}
              </th>
              <th className="px-3 py-2 text-right font-medium">
                {k('report.colOnTime')}
              </th>
              <th className="px-3 py-2 text-right font-medium">
                {k('report.colAvg')}
              </th>
            </tr>
          </thead>
          <tbody>
            {r.rows.map((row) => (
              <tr key={row.category} className="border-b">
                <td className="px-3 py-2">{k(`category.${row.category}`)}</td>
                {cells(row)}
              </tr>
            ))}
            <tr className="font-bold">
              <td className="px-3 py-2">{k('report.total')}</td>
              {cells(r.totals)}
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  )
}
