import { useNavigate, useSearch } from '@tanstack/react-router'
import { FileSpreadsheet, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { FilterSelect } from '@/modules/common/components/filter-select'
import { KpiCard } from '@/modules/common/components/kpi-card'
import { PillButton } from '@/modules/common/components/pills'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { complaintsApi } from '../api/client'
import { useComplaintReport } from '../api/queries'
import {
  CategoryTable,
  daysText,
  FlowCard,
  OutcomesCard,
  pctText,
} from '../components/report-cards'
import {
  COMPLAINT_CATEGORIES,
  type ComplaintReport,
  type ComplaintReportSearch,
  REPORT_PERIODS,
} from '../model/types'

/** `/complaints/report` (design `Cmp_Report`): period + category, KPIs, flow, outcomes, table. */
export function ComplaintReportPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const search = useSearch({ from: '/_app/complaints/report' })
  const navigate = useNavigate({ from: '/complaints/report' })
  const params: ComplaintReportSearch = {
    period: search.period ?? 'quarter',
    category: search.category,
  }
  const report = useComplaintReport(params)
  const [exporting, setExporting] = useState(false)
  const go = (patch: ComplaintReportSearch) =>
    navigate({ search: (s) => ({ ...s, ...patch }) })
  const year = todayIso().slice(0, 4)

  const excel = async () => {
    setExporting(true)
    try {
      await complaintsApi.reportXlsx(params)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-5 print:hidden">
        <PageHeader
          title={k('report.title')}
          description={
            report.data && `${dmy(report.data.from)} – ${dmy(report.data.to)}`
          }
          actions={
            <>
              <Button
                variant="outline"
                disabled={!report.data}
                onClick={() => window.print()}
              >
                <Printer className="mr-2 size-4" />
                {k('report.pdf')}
              </Button>
              <Button variant="outline" disabled={exporting} onClick={excel}>
                <FileSpreadsheet className="mr-2 size-4" />
                {k('report.excel')}
              </Button>
            </>
          }
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-sm">
            {k('report.periodLabel')}
          </span>
          {REPORT_PERIODS.map((p) => (
            <PillButton
              key={p}
              pressed={params.period === p}
              onClick={() => go({ period: p })}
            >
              {k(`report.period.${p}`, { year })}
            </PillButton>
          ))}
          <FilterSelect
            value={params.category}
            allLabel={k('list.allCategories')}
            options={COMPLAINT_CATEGORIES}
            label={(c) => k(`category.${c}`)}
            onChange={(category) => go({ category })}
          />
        </div>
        {report.isLoading ? (
          <LoadingState />
        ) : !report.data ? (
          <EmptyState
            title={t('modules.common.loadError')}
            action={
              <Button onClick={() => report.refetch()}>
                {t('modules.common.retry')}
              </Button>
            }
          />
        ) : report.data.totals.received === 0 ? (
          <div className="rounded-lg border bg-card">
            <EmptyState
              title={k('report.empty')}
              description={k('report.emptyHint')}
              action={
                params.category && (
                  <Button
                    variant="outline"
                    onClick={() => go({ category: undefined })}
                  >
                    {k('report.clear')}
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <ReportBody r={report.data} />
        )}
      </div>
      {report.data && <ReportPrint r={report.data} />}
    </div>
  )
}

function Kpis({ r }: { r: ComplaintReport }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.report',
  })
  const f = r.totals
  const donePct = f.received > 0 ? Math.round((f.done / f.received) * 100) : 0
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard
        label={k('kReceived')}
        value={f.received}
        note={k('kReceivedNote')}
        tone="ink"
        highlight
      />
      <KpiCard
        label={k('kDone')}
        value={f.done}
        note={k('kDoneNote', { pct: donePct })}
      />
      <KpiCard
        label={k('kOnTime')}
        value={pctText(f.on_time_pct)}
        note={k('kOnTimeNote')}
        tone={f.on_time_pct !== null && f.on_time_pct < 85 ? 'warn' : 'accent'}
      />
      <KpiCard
        label={k('kAvg')}
        value={f.avg_days === null ? '—' : k('kAvgValue', { n: f.avg_days })}
        note={k('kAvgNote')}
        tone="info"
      />
    </div>
  )
}

function ReportBody({ r }: { r: ComplaintReport }) {
  return (
    <>
      <Kpis r={r} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <FlowCard r={r} />
        <OutcomesCard r={r} />
      </div>
      <CategoryTable r={r} />
    </>
  )
}

/** The A4 page the browser prints to PDF (only visible in print). */
function ReportPrint({ r }: { r: ComplaintReport }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const f = r.totals
  return (
    <article className="print-area mx-auto hidden max-w-[210mm] space-y-4 bg-white p-8 text-black text-sm print:block">
      <header className="text-center">
        <p className="m-0">{k('print.org')}</p>
        <h1 className="m-0 font-bold text-lg">{k('report.title')}</h1>
        <p className="m-0">
          {dmy(r.from)} – {dmy(r.to)}
          {r.category && ` · ${k(`category.${r.category}`)}`}
        </p>
      </header>
      <p className="m-0">
        {k('report.kReceived')}: <b>{f.received}</b> · {k('report.kDone')}:{' '}
        <b>{f.done}</b> · {k('report.kOnTime')}: <b>{pctText(f.on_time_pct)}</b>{' '}
        · {k('report.kAvg')}: <b>{daysText(f.avg_days)}</b>
      </p>
      <CategoryTable r={r} />
      <p className="m-0 text-right text-xs">
        {k('report.printedBy', { date: dmy(todayIso()) })}
      </p>
    </article>
  )
}
