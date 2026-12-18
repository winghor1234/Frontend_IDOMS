import { Link, useSearch } from '@tanstack/react-router'
import { Archive, BarChart3, Download, Eye, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { ExportDialog } from '../components/export-dialog'
import { GroupChart } from '../components/group-chart'
import { KindTabs } from '../components/kind-tabs'
import { KpiRow } from '../components/kpi-row'
import { OverviewView } from '../components/overview-view'
import { ReportFiltersCard } from '../components/report-filters'
import { ReportTable } from '../components/report-table'
import { useReportPage } from '../hooks/use-report-page'
import { groupsOf, kpisOf, MODE } from '../model/report.rules'
import type { ReportKind } from '../model/types'

/** /reports (overview) and /reports/view?kind= (one report) — same header, tabs and filters. */
export function ReportsPage({ view }: { view: boolean }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const search = useSearch({ strict: false })
  const kind: ReportKind | undefined = view
    ? (search.kind ?? 'OBLIGATION')
    : undefined
  const p = useReportPage(search, kind)
  const x = p.exportDialog
  const loaded = p.data.data
  const noData = !!loaded && p.rows.length === 0

  const body = () => {
    if (p.data.isLoading) return <LoadingState />
    if (!loaded)
      return (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => p.data.refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      )
    if (noData)
      return (
        <EmptyState
          icon={<BarChart3 />}
          title={k('empty.title')}
          description={
            kind === 'OVERDUE' && loaded.rows.length > 0
              ? k('empty.overdue')
              : k('empty.why', { filters: p.words.line })
          }
          action={
            <div className="flex gap-2">
              <Button
                onClick={() =>
                  p.setFilters({
                    year: undefined,
                    quarter: undefined,
                    province_id: undefined,
                    district_id: undefined,
                    sector: undefined,
                    compliance: undefined,
                    q: undefined,
                  })
                }
              >
                {k('empty.clear')}
              </Button>
              <Button variant="outline" onClick={() => p.open(undefined)}>
                {k('empty.toOverview')}
              </Button>
            </div>
          }
        />
      )
    if (!kind)
      return (
        <OverviewView
          data={loaded}
          yearLabel={`${p.words.year} · ${p.words.period}`}
          onOpen={p.open}
        />
      )
    return (
      <div className="space-y-4">
        {(kind === 'COMPLIANCE' || kind === 'AUDIT') && (
          <p className="m-0 text-muted-foreground text-sm">{k('auditNote')}</p>
        )}
        <KpiRow kpis={kpisOf(kind, p.rows)} />
        <GroupChart
          mode={MODE[kind]}
          groups={groupsOf(kind, p.rows, p.group)}
          by={p.group}
          onBy={p.setGroup}
          onDrill={p.drill}
        />
        <ReportTable
          kind={kind}
          rows={p.rows}
          page={search.page ?? 1}
          sort={search.sort}
          onPage={p.setPage}
          onSort={p.toggleSort}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={kind ? k(`kindName.${kind}`) : k('title')}
        description={kind ? k(`kindDesc.${kind}`) : k('description')}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/reports/exports">
                <Archive className="mr-2 size-4" />
                {k('actions.exports')}
              </Link>
            </Button>
            <Button
              variant="outline"
              disabled={noData || !loaded}
              onClick={p.preview}
            >
              <Eye className="mr-2 size-4" />
              {k('actions.preview')}
            </Button>
            <Button
              variant="outline"
              disabled={noData || !loaded}
              onClick={() => x.setFormat('XLSX')}
            >
              <Download className="mr-2 size-4" />
              {k('actions.excel')}
            </Button>
            <Button
              disabled={noData || !loaded}
              onClick={() => x.setFormat('PDF')}
            >
              <Printer className="mr-2 size-4" />
              {k('actions.pdf')}
            </Button>
          </div>
        }
      />
      <KindTabs value={kind} onChange={p.open} />
      <ReportFiltersCard
        filters={p.filters}
        words={p.words}
        context={p.context}
        onChange={p.setFilters}
      />
      {body()}
      <ExportDialog
        key={x.format ? 'open' : 'closed'}
        open={x.format !== null}
        name={k(`kindName.${x.kind}`)}
        format={x.format ?? 'XLSX'}
        filterLabel={p.words.label}
        rows={kind ? p.rows.length : (loaded?.rows.length ?? 0)}
        fileName={x.fileName}
        busy={x.busy}
        onFormat={x.setFormat}
        onCancel={() => x.setFormat(null)}
        onCreate={x.create}
      />
    </div>
  )
}
