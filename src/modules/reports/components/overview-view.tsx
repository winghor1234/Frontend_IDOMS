import {
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  TriangleAlert,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { KpiCard, type KpiTone } from '@/modules/common/components/kpi-card'
import { Button } from '@/shared/components/ui/button'
import { useCellText } from '../hooks/use-cell-text'
import { millions, num, overviewOf, widthOf } from '../model/report.rules'
import {
  type Compliance,
  KINDS,
  type ReportData,
  type ReportKind,
} from '../model/types'
import { SEGMENT_BG } from './segment'

const ICON = {
  BUSINESS: Building2,
  OBLIGATION: FileText,
  PAYMENT: Wallet,
  COMPLIANCE: ShieldCheck,
  AUDIT: ClipboardCheck,
  OVERDUE: TriangleAlert,
  NOTIFICATION: Bell,
} as const
const BAR = { OK: 'brand', PARTIAL: 'amber', NON: 'red', WAIT: 'grey' } as const

/** ພາບລວມລາຍງານ: four tiles (each opens its report), money per month, compliance, the catalogue. */
export function OverviewView({
  data,
  yearLabel,
  onOpen,
}: {
  data: ReportData
  yearLabel: string
  onOpen: (kind: ReportKind, compliance?: Compliance) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const text = useCellText()
  const o = overviewOf(data.rows)
  const m = (v: number) => text({ t: 'money', v }, { unit: true })
  const tiles: {
    label: string
    value: string
    note: string
    tone: KpiTone
    kind: ReportKind
  }[] = [
    {
      label: k('ov.billed'),
      value: m(o.billed),
      note: k('ov.billedSub', { n: data.rows.length }),
      tone: 'ink',
      kind: 'OBLIGATION',
    },
    {
      label: k('ov.paid'),
      value: m(o.paid),
      note: k('ov.paidSub', { pct: o.paidPct }),
      tone: 'accent',
      kind: 'PAYMENT',
    },
    {
      label: k('ov.owed'),
      value: m(o.owed),
      note: k('ov.owedSub', { value: m(o.overdue) }),
      tone: 'bad',
      kind: 'OVERDUE',
    },
    {
      label: k('ov.score'),
      value: text({ t: 'pct', v: o.score }),
      note: k('ov.scoreSub', { n: o.nonCompliant }),
      tone: 'warn',
      kind: 'COMPLIANCE',
    },
  ]
  const months = data.months.map((x) => ({
    label: String(x.month).padStart(2, '0'),
    v: num(x.received),
  }))
  const max = Math.max(0, ...months.map((x) => x.v))
  const received = months.reduce((a, x) => a + x.v, 0)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((x, i) => (
          <button
            key={x.kind}
            type="button"
            className="text-left"
            onClick={() => onOpen(x.kind)}
          >
            <KpiCard
              label={x.label}
              value={x.value}
              note={x.note}
              tone={x.tone}
              highlight={i === 0}
            />
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-lg border bg-card">
          <header className="flex items-center border-b px-4 py-3">
            <h2 className="m-0 font-semibold text-base">{k('ov.months')}</h2>
            <span className="ml-auto text-muted-foreground text-sm">
              {yearLabel}
            </span>
          </header>
          <div className="p-4">
            <div
              role="img"
              aria-label={k('ov.monthsAria', { value: m(received) })}
              className="flex h-44 items-end gap-2"
            >
              {months.map((x) => (
                <div
                  key={x.label}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-[11px] tabular-nums">
                    {millions(x.v)}
                  </span>
                  <div
                    className="w-full rounded-t bg-primary"
                    style={{ height: `${widthOf(x.v, max) * 0.88}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-2 text-muted-foreground text-xs">
              {months.map((x) => (
                <span key={x.label} className="flex-1 text-center">
                  {x.label}
                </span>
              ))}
            </div>
          </div>
        </section>
        <section className="rounded-lg border bg-card">
          <header className="border-b px-4 py-3">
            <h2 className="m-0 font-semibold text-base">
              {k('ov.complianceTitle')}
            </h2>
          </header>
          <div className="space-y-3 p-4">
            {o.compliance.map((c) => (
              <button
                key={c.key}
                type="button"
                className="flex w-full flex-col gap-1 text-left"
                onClick={() => onOpen('COMPLIANCE', c.key)}
              >
                <span className="flex justify-between text-sm">
                  <span>{k(`compliance.${c.key}`)}</span>
                  <strong className="tabular-nums">{c.n}</strong>
                </span>
                <span className="block h-2 w-full overflow-hidden rounded-full bg-muted">
                  <span
                    className={`block h-full ${SEGMENT_BG[BAR[c.key]]}`}
                    style={{ width: `${c.pct}%` }}
                  />
                </span>
              </button>
            ))}
            <p className="m-0 text-muted-foreground text-xs">
              {k('auditNote')}
            </p>
          </div>
        </section>
      </div>
      <section className="rounded-lg border bg-card">
        <header className="border-b px-4 py-3">
          <h2 className="m-0 font-semibold text-base">{k('ov.catalog')}</h2>
        </header>
        <ul className="m-0 list-none divide-y p-0">
          {KINDS.map((kind) => {
            const Icon = ICON[kind] ?? BarChart3
            return (
              <li key={kind} className="flex items-center gap-3 px-4 py-3">
                <Icon aria-hidden className="size-5 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <button
                    type="button"
                    className="font-semibold text-primary hover:underline"
                    onClick={() => onOpen(kind)}
                  >
                    {k(`kindName.${kind}`)}
                  </button>
                  <span className="block text-muted-foreground text-sm">
                    {k(`kindDesc.${kind}`)}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onOpen(kind)}
                >
                  {k('actions.open')}
                </Button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
