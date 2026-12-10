import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, FileText, Plus, Send } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { ListPager } from '@/modules/common/components/list-pager'
import { NoResults } from '@/modules/common/components/no-results'
import { SelectionBar } from '@/modules/common/components/selection-bar'
import { useRowSelection } from '@/modules/common/hooks/use-row-selection'
import { kip } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { obligationsApi } from '../api/client'
import {
  useBulkSubmit,
  useObligationSummary,
  useObligationsQuery,
} from '../api/queries'
import { OblFilters, OblStageTabs } from '../components/obl-list-filters'
import { OblTable } from '../components/obl-table'
import {
  filtersOf,
  isFiltered,
  listParams,
  NO_FILTERS,
  OBL_PAGE_SIZE,
  type OblListSearch,
  submittableIds,
} from '../model/list.rules'

/**
 * ພັນທະ (design `Obl` list): stage tabs, filters + chips, the table with ticks for bulk
 * "ສົ່ງກວດກາ" / export, and the pager. Everything lives in the URL.
 */
export function ObligationsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.list',
  })
  const canManage = useCan('obligations.manage')
  const search = useSearch({ from: '/_app/obligations/' })
  const navigate = useNavigate({ from: '/obligations/' })
  const setSearch = (patch: Partial<OblListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const q = useDebounce(search.q ?? '', 300)
  const params = listParams({ ...search, q })
  const list = useObligationsQuery(params)
  const summary = useObligationSummary(filtersOf({ ...search, q })).data
  const { selected, toggle, toggleAll, clear } = useRowSelection()
  const bulk = useBulkSubmit()
  const [exporting, setExporting] = useState(false)
  const rows = list.data?.items ?? []
  const toSubmit = submittableIds(rows, selected)
  const filtered = isFiltered(search)

  async function exportXlsx(ids?: string[]) {
    setExporting(true)
    try {
      await obligationsApi.exportXlsx(params, ids)
    } catch {
      toast.error(t('modules.common.loadError'))
    } finally {
      setExporting(false)
    }
  }

  async function submitSelected() {
    const { sent, failed } = await bulk.mutateAsync(toSubmit)
    if (sent) toast.success(k('bulkSent', { count: sent }))
    if (failed) toast.error(k('bulkFailed', { count: failed }))
    clear()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description', {
          amount: kip(summary?.outstanding ?? 0),
        })}
        actions={
          <>
            <Button
              variant="outline"
              disabled={exporting}
              onClick={() => exportXlsx()}
            >
              <Download className="mr-2 size-4" />
              {k('export')}
            </Button>
            {canManage && (
              <Button asChild>
                <Link to="/obligations/new">
                  <Plus className="mr-2 size-4" />
                  {k('create')}
                </Link>
              </Button>
            )}
          </>
        }
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <OblStageTabs
          summary={summary}
          value={search.stage}
          onChange={(stage) => setSearch({ stage })}
        />
        <OblFilters search={search} summary={summary} onChange={setSearch} />

        <SelectionBar count={selected.size} onClear={clear}>
          {canManage && (
            <Button
              size="sm"
              disabled={!toSubmit.length || bulk.isPending}
              title={toSubmit.length ? undefined : k('bulkNone')}
              onClick={submitSelected}
            >
              <Send className="mr-2 size-4" />
              {k('bulkSubmit', { count: toSubmit.length })}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={exporting}
            onClick={() => exportXlsx([...selected])}
          >
            <Download className="mr-2 size-4" />
            {t('modules.common.list.exportExcel')}
          </Button>
        </SelectionBar>

        {list.isLoading ? (
          <LoadingState />
        ) : list.isError ? (
          <EmptyState
            title={t('modules.common.loadError')}
            action={
              <Button onClick={() => list.refetch()}>
                {t('modules.common.retry')}
              </Button>
            }
          />
        ) : !rows.length ? (
          <NoResults
            icon={FileText}
            title={k('emptyTitle')}
            text={filtered ? k('emptyFiltered') : k('empty')}
            onClear={
              filtered
                ? () => setSearch({ ...NO_FILTERS, stage: undefined })
                : undefined
            }
          />
        ) : (
          <OblTable
            rows={rows}
            selected={selected}
            onToggle={toggle}
            onToggleAll={(on) =>
              toggleAll(
                rows.map((r) => r.id),
                on
              )
            }
            desc={Boolean(search.desc)}
            onSort={() => setSearch({ desc: search.desc ? undefined : true })}
          />
        )}

        {rows.length > 0 && (
          <ListPager
            page={search.page ?? 1}
            pageSize={OBL_PAGE_SIZE}
            shown={rows.length}
            total={list.data?.total ?? 0}
            onPage={(n) => setSearch({ page: n })}
          />
        )}
      </section>
    </div>
  )
}
