import { Link } from '@tanstack/react-router'
import { FileSpreadsheet, History, Upload } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { KpiCard } from '@/modules/common/components/kpi-card'
import { NoResults } from '@/modules/common/components/no-results'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useImportSummary } from '../api/queries'
import { JobDetailDialog } from '../components/job-detail-dialog'
import { JobTable } from '../components/job-table'
import { TypeCards } from '../components/type-cards'
import type { JobListItem } from '../model/types'

/** /imports — the three kinds, this month's numbers and the latest imports. */
export function ImportsDashboardPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const summary = useImportSummary()
  const [viewing, setViewing] = useState<JobListItem | null>(null)
  if (summary.isLoading) return <LoadingState />
  if (!summary.data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => summary.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )
  const { types, month, recent } = summary.data
  const canRun = types.some((c) => c.can_run)

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/imports/history">
                <History className="mr-2 size-4" />
                {k('history')}
              </Link>
            </Button>
            {canRun && (
              <Button asChild>
                <Link to="/imports/new">
                  <Upload className="mr-2 size-4" />
                  {k('start')}
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <TypeCards types={types} />
      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard label={k('kpi.files')} value={month.files} highlight />
        <KpiCard
          label={k('kpi.imported')}
          value={month.imported_rows}
          tone="ink"
          note={k('kpi.importedSub', { total: month.total_rows })}
        />
        <KpiCard
          label={k('kpi.notImported')}
          value={Math.max(month.total_rows - month.imported_rows, 0)}
          tone="warn"
          note={k('kpi.notImportedSub')}
        />
      </div>
      <section className="overflow-hidden rounded-lg border bg-card">
        <header className="flex items-center border-b px-4 py-3">
          <h2 className="m-0 font-semibold text-base">{k('recent')}</h2>
          <Button asChild variant="link" className="ml-auto">
            <Link to="/imports/history">{k('seeAll')}</Link>
          </Button>
        </header>
        {recent.length ? (
          <JobTable items={recent} onView={setViewing} />
        ) : (
          <NoResults
            icon={FileSpreadsheet}
            title={k('emptyTitle')}
            text={k('emptyText')}
          />
        )}
      </section>
      <JobDetailDialog job={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}
