import { useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { dmy, todayIso } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useReportData } from '../api/queries'
import { ReportDoc } from '../components/report-doc'
import { useFilterWords } from '../hooks/use-report-filters'
import { kpisOf, rowsFor } from '../model/report.rules'

/** /reports/preview — the A4 page of one report with the current filters; prints itself after "PDF". */
export function ReportPreviewPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const {
    kind = 'OBLIGATION',
    print,
    summary,
    chart,
    ...filters
  } = useSearch({ from: '/_app/reports/preview' })
  const navigate = useNavigate()
  const words = useFilterWords(filters)
  const data = useReportData(filters)
  const rows = rowsFor(kind, data.data?.rows ?? [])
  const ready = !!data.data && !data.isFetching

  useEffect(() => {
    if (print && ready) window.print()
  }, [print, ready])

  if (data.isLoading) return <LoadingState />
  if (!data.data) return <EmptyState title={t('modules.common.loadError')} />
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Button
          variant="outline"
          size="icon"
          aria-label={k('preview.back')}
          onClick={() =>
            void navigate({ to: '/reports/view', search: { ...filters, kind } })
          }
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="m-0 font-semibold text-2xl">{k('preview.title')}</h1>
          <p className="m-0 text-muted-foreground text-sm">
            {k('preview.desc')}
          </p>
        </div>
        <Button onClick={() => window.print()}>
          <Printer className="mr-2 size-4" />
          {k('preview.print')}
        </Button>
      </div>
      <ReportDoc
        kind={kind}
        rows={rows}
        kpis={kpisOf(kind, rows)}
        context={`${k('filter.year', { year: words.year })} · ${words.period} · ${dmy(todayIso())}`}
        filterLine={words.line}
        summary={summary !== false}
        chart={chart !== false}
      />
    </div>
  )
}
