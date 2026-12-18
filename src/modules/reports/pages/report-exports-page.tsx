import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Archive, BarChart3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useDebounce } from '@/core/hooks/use-debounce'
import { FilterSelect } from '@/modules/common/components/filter-select'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useReportExports } from '../api/queries'
import { ExportsTable } from '../components/exports-table'
import { useRunExport } from '../hooks/use-run-export'
import { type ExportItem, type ExportsSearch, FORMATS } from '../model/types'

const PAGE_SIZE = 20

/** /reports/exports?q&format&page — files made from the reports; Excel files are kept 30 days. */
export function ReportExportsPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const search = useSearch({ from: '/_app/reports/exports' })
  const navigate = useNavigate({ from: '/reports/exports' })
  const setSearch = (patch: Partial<ExportsSearch>) => {
    void navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  }
  const q = useDebounce(search.q ?? '', 300) || undefined
  const page = search.page ?? 1
  const list = useReportExports({ q, format: search.format, page }, PAGE_SIZE)
  const runner = useRunExport()
  const total = list.data?.total ?? 0
  const again = ({ kind, format, filters, filter_label }: ExportItem) => {
    const { summary, chart, ...rest } = filters
    runner.run({
      kind,
      format,
      filters: rest,
      filter_label,
      summary: summary !== false,
      chart: chart !== false,
    })
  }
  const toReports = (
    <Button asChild>
      <Link to="/reports">
        <BarChart3 className="mr-2 size-4" />
        {k('exports.toReports')}
      </Link>
    </Button>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('exports.title')}
        description={k('exports.description')}
        actions={toReports}
      />
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 p-3">
          <div className="min-w-56 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('exports.search')}
            />
          </div>
          <FilterSelect
            value={search.format}
            allLabel={k('exports.allFormats')}
            options={FORMATS}
            label={(f) => (f === 'XLSX' ? 'Excel' : 'PDF')}
            onChange={(format) => setSearch({ format })}
          />
          <span className="ml-auto text-muted-foreground text-sm">
            {k('exports.found', { count: total })}
          </span>
        </div>
        {list.isLoading ? (
          <LoadingState />
        ) : total === 0 ? (
          <NoResults
            icon={Archive}
            title={k('exports.emptyTitle')}
            text={k('exports.emptyText')}
            action={toReports}
          />
        ) : (
          <>
            <ExportsTable
              items={list.data?.items ?? []}
              busy={runner.busy}
              onOpen={runner.deliver}
              onAgain={again}
            />
            <ListPager
              page={page}
              pageSize={PAGE_SIZE}
              shown={list.data?.items.length ?? 0}
              total={total}
              onPage={(p) =>
                navigate({ search: (s) => ({ ...s, page: p }), replace: true })
              }
            />
          </>
        )}
      </section>
    </div>
  )
}
