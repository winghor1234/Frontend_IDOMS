import { useNavigate, useSearch } from '@tanstack/react-router'
import { Download, History } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useDebounce } from '@/core/hooks/use-debounce'
import { SimpleSelect } from '@/modules/common/components/field'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { approvalsApi, HISTORY_PAGE } from '../api/client'
import { useDecisionHistory } from '../api/queries'
import { HistoryTable } from '../components/history-table'
import { recentMonths } from '../model/queue.rules'
import {
  type DecisionResult,
  type HistorySearch,
  QUEUE_TYPES,
  type QueueType,
} from '../model/types'

const ALL = 'all'
const RESULTS: DecisionResult[] = ['APPROVED', 'RETURNED', 'REJECTED']

/** ປະຫວັດການຕັດສິນ (design `Apv` history): every decision with who, why and SLA. */
export function HistoryPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.historyPage',
  })
  const search = useSearch({ from: '/_app/approvals/history' })
  const navigate = useNavigate({ from: '/approvals/history' })
  const setSearch = (patch: Partial<HistorySearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const q = useDebounce(search.q ?? '', 300)
  const filters = { ...search, q: q || undefined }
  const list = useDecisionHistory(filters)
  const [exporting, setExporting] = useState(false)
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const page = search.page ?? 1
  const pages = Math.max(1, Math.ceil(total / HISTORY_PAGE))

  async function exportXlsx() {
    setExporting(true)
    try {
      await approvalsApi.historyXlsx(filters)
    } catch {
      toast.error(t('modules.common.loadError'))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button variant="outline" disabled={exporting} onClick={exportXlsx}>
            <Download className="mr-2 size-4" />
            {k('export')}
          </Button>
        }
      />
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('search')}
            />
          </div>
          <div className="w-40">
            <SimpleSelect<QueueType | typeof ALL>
              value={search.type ?? ALL}
              onChange={(v) => setSearch({ type: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('allTypes') },
                ...QUEUE_TYPES.map((v) => ({
                  value: v,
                  label: t(`modules.approvals.type.${v}`),
                })),
              ]}
            />
          </div>
          <div className="w-40">
            <SimpleSelect<DecisionResult | typeof ALL>
              value={search.result ?? ALL}
              onChange={(v) => setSearch({ result: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('allResults') },
                ...RESULTS.map((v) => ({
                  value: v,
                  label: k(`resultName.${v}`),
                })),
              ]}
            />
          </div>
          <div className="w-36">
            <SimpleSelect
              value={search.month ?? ALL}
              onChange={(v) => setSearch({ month: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('allTime') },
                ...recentMonths(new Date()).map((m) => ({
                  value: m,
                  label: k('month', { month: m.slice(5), year: m.slice(0, 4) }),
                })),
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: total })}
          </span>
        </div>

        {list.isLoading ? (
          <LoadingState />
        ) : rows.length ? (
          <>
            <HistoryTable rows={rows} />
            <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-muted-foreground text-sm">
              <span>{k('shown', { count: rows.length })}</span>
              {pages > 1 && (
                <span className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setSearch({ page: page - 1 })}
                  >
                    {k('prev')}
                  </Button>
                  <span className="tabular-nums">
                    {page} / {pages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= pages}
                    onClick={() => setSearch({ page: page + 1 })}
                  >
                    {k('next')}
                  </Button>
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <History aria-hidden className="size-6 text-muted-foreground" />
            <h2 className="m-0 font-bold text-base">{k('empty')}</h2>
            <p className="m-0 text-muted-foreground text-sm">
              {k('emptyText')}
            </p>
            <Button
              variant="outline"
              onClick={() =>
                setSearch({
                  q: undefined,
                  type: undefined,
                  result: undefined,
                  month: undefined,
                })
              }
            >
              {k('clearFilters')}
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
