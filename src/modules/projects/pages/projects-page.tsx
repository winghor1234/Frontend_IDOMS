import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Bell, Building2, Download, FileUp, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { ListPager } from '@/modules/common/components/list-pager'
import { NoResults } from '@/modules/common/components/no-results'
import { SelectionBar } from '@/modules/common/components/selection-bar'
import { useRowSelection } from '@/modules/common/hooks/use-row-selection'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { projectsApi } from '../api/client'
import { useProjectSummary, useProjectsQuery } from '../api/queries'
import { BizFilters, BizTabs } from '../components/biz-filters'
import { BizMap } from '../components/biz-map'
import { BizTable } from '../components/biz-table'
import { useBizActions } from '../hooks/use-biz-actions'
import { listParams } from '../model/biz.rules'
import {
  BIZ_PAGE_SIZE,
  type BizListSearch,
  type ProjectListItem,
} from '../model/types'

/**
 * ໜ່ວຍທຸລະກິດ (design `Biz` list): status tabs, search + province / sector filters, the table
 * (tick rows to export them) or the map, and the row actions.
 */
export function ProjectsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.list',
  })
  const canManage = useCan('projects.manage')
  const canImport = useCan('imports.run')
  const canNotify = useCan('messaging.send')
  const search = useSearch({ from: '/_app/projects/' })
  const navigate = useNavigate({ from: '/projects/' })
  const setSearch = (patch: Partial<BizListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const q = useDebounce(search.q ?? '', 300)
  const params = listParams({ ...search, q })
  const list = useProjectsQuery(params)
  const summary = useProjectSummary().data
  const actions = useBizActions()
  const { selected, toggle, toggleAll, clear } = useRowSelection()
  const [exporting, setExporting] = useState(false)
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const page = search.page ?? 1
  const filtered = Boolean(
    search.q || search.province || search.sector || search.compliance
  )
  // The compose form picks companies; the ticks hold project ids (this page's rows).
  const pickedCompanies = [
    ...new Set(rows.filter((r) => selected.has(r.id)).map((r) => r.company.id)),
  ].join(',')

  async function exportXlsx(ids?: string[]) {
    setExporting(true)
    try {
      await projectsApi.exportXlsx(params, ids)
    } catch {
      toast.error(t('modules.common.loadError'))
    } finally {
      setExporting(false)
    }
  }

  const rowActions = {
    onCreateObligation: (p: ProjectListItem) => actions.createObligation(p.id),
    onSuspend: (p: ProjectListItem) =>
      actions.askSuspend({ id: p.id, name: p.company.name }),
    onReactivate: (p: ProjectListItem) =>
      actions.reactivate({ id: p.id, name: p.company.name }),
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description', {
          total: summary?.all ?? 0,
          expiring: summary?.expiring ?? 0,
          non: summary?.non ?? 0,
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
            {canImport && (
              <Button asChild variant="outline">
                <Link to="/imports/new" search={{ type: 'COMPANY' }}>
                  <FileUp className="mr-2 size-4" />
                  {k('importExcel')}
                </Link>
              </Button>
            )}
            {canManage && (
              <Button asChild>
                <Link to="/projects/register">
                  <Plus className="mr-2 size-4" />
                  {k('register')}
                </Link>
              </Button>
            )}
          </>
        }
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <BizTabs
          counts={summary}
          value={search.tab ?? 'all'}
          onChange={(tab) =>
            setSearch({ tab: tab === 'all' ? undefined : tab })
          }
        />
        <BizFilters search={search} found={total} onChange={setSearch} />

        <SelectionBar count={selected.size} onClear={clear}>
          <Button
            size="sm"
            variant="outline"
            disabled={exporting}
            onClick={() => exportXlsx([...selected])}
          >
            <Download className="mr-2 size-4" />
            {t('modules.common.list.exportExcel')}
          </Button>
          {canNotify && pickedCompanies && (
            <Button size="sm" asChild>
              <Link to="/messaging/new" search={{ companies: pickedCompanies }}>
                <Bell className="mr-2 size-4" />
                {k('notify')}
              </Link>
            </Button>
          )}
        </SelectionBar>

        {list.isLoading ? (
          <LoadingState />
        ) : list.isError ? (
          <EmptyState
            title={k('loadError')}
            description={k('loadErrorText')}
            action={
              <Button onClick={() => list.refetch()}>
                {t('modules.common.retry')}
              </Button>
            }
          />
        ) : !rows.length ? (
          <NoResults
            icon={Building2}
            title={k('emptyTitle')}
            text={filtered ? k('emptyFiltered') : k('empty')}
            onClear={
              filtered
                ? () =>
                    setSearch({
                      q: undefined,
                      province: undefined,
                      sector: undefined,
                      compliance: undefined,
                      tab: undefined,
                    })
                : undefined
            }
          />
        ) : search.view === 'map' ? (
          <BizMap key={`${page}-${q}`} rows={rows} />
        ) : (
          <BizTable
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
            {...rowActions}
          />
        )}

        {rows.length > 0 && (
          <ListPager
            page={page}
            pageSize={BIZ_PAGE_SIZE}
            shown={rows.length}
            total={total}
            onPage={(n) => setSearch({ page: n })}
          />
        )}
      </section>
      {actions.dialog}
    </div>
  )
}
