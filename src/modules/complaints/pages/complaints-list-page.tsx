import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, MessageCircle, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { errorText } from '@/modules/common/api/errors'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { FilterChips } from '@/modules/common/components/filter-chips'
import { FilterSelect } from '@/modules/common/components/filter-select'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { SelectionBar } from '@/modules/common/components/selection-bar'
import { useRowSelection } from '@/modules/common/hooks/use-row-selection'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { complaintsApi } from '../api/client'
import { useComplaintOptions, useComplaints } from '../api/queries'
import { AssignDialog } from '../components/assign-dialog'
import { ComplaintTable } from '../components/complaint-table'
import { useAbilities } from '../hooks/use-abilities'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  type ComplaintListSearch,
  LIST_TABS,
} from '../model/types'

const ALL = 'all'
const TABS = [ALL, ...LIST_TABS] as const
const PAGE_SIZE = 20

/** ຄຳຮ້ອງທຸກ (design `Cmp_List`): tabs, search + 4 filters, ticks → assign / export. */
export function ComplaintsListPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const search = useSearch({ from: '/_app/complaints/list' })
  const navigate = useNavigate({ from: '/complaints/list' })
  const setSearch = (patch: Partial<ComplaintListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const can = useAbilities()
  const officers = useComplaintOptions('').data?.officers ?? []
  const sel = useRowSelection()
  const [assigning, setAssigning] = useState(false)
  const q = useDebounce(search.q ?? '', 300)
  const page = search.page ?? 1
  const filters = {
    tab: search.tab,
    q: q || undefined,
    category: search.category,
    priority: search.priority,
    status: search.status,
    officer_id: search.officer,
  }
  const list = useComplaints({
    ...filters,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const counts = list.data?.counts
  const officerName = (id: string) =>
    officers.find((o) => o.officer.id === id)?.officer.name ?? id
  const clear = () =>
    setSearch({
      tab: undefined,
      q: undefined,
      category: undefined,
      priority: undefined,
      status: undefined,
      officer: undefined,
    })
  const chips = [
    search.q && {
      label: k('list.chipQ', { value: search.q }),
      onRemove: () => setSearch({ q: undefined }),
    },
    search.category && {
      label: k(`category.${search.category}`),
      onRemove: () => setSearch({ category: undefined }),
    },
    search.priority && {
      label: k('list.chipPriority', {
        value: k(`priority.${search.priority}`),
      }),
      onRemove: () => setSearch({ priority: undefined }),
    },
    search.status && {
      label: k(`status.${search.status}`),
      onRemove: () => setSearch({ status: undefined }),
    },
    search.officer && {
      label: officerName(search.officer),
      onRemove: () => setSearch({ officer: undefined }),
    },
  ].filter((c) => !!c)

  const download = (ids?: string) =>
    complaintsApi
      .exportXlsx(ids ? { ids } : filters)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('list.description', {
          total: counts?.all ?? 0,
          unassigned: counts?.unassigned ?? 0,
          late: counts?.late ?? 0,
        })}
        actions={
          <>
            <Button variant="outline" onClick={() => download()}>
              <Download className="mr-2 size-4" />
              {k('export')}
            </Button>
            {can.manage && (
              <Button asChild>
                <Link to="/complaints/new">
                  <Plus className="mr-2 size-4" />
                  {k('create')}
                </Link>
              </Button>
            )}
          </>
        }
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <CountTabs
          label={k('list.tabsLabel')}
          value={search.tab ?? ALL}
          onChange={(v) =>
            setSearch({
              tab: v === ALL ? undefined : (v as ComplaintListSearch['tab']),
            })
          }
          tabs={TABS.map((v) => ({
            value: v,
            label: k(`list.tab.${v}`),
            count: counts?.[v],
          }))}
        />
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('list.search')}
            />
          </div>
          <FilterSelect
            value={search.category}
            allLabel={k('list.allCategories')}
            options={COMPLAINT_CATEGORIES}
            label={(v) => k(`category.${v}`)}
            onChange={(category) => setSearch({ category })}
          />
          <FilterSelect
            value={search.priority}
            allLabel={k('list.allPriorities')}
            options={COMPLAINT_PRIORITIES}
            label={(v) => k(`priority.${v}`)}
            onChange={(priority) => setSearch({ priority })}
          />
          <FilterSelect
            value={search.status}
            allLabel={k('list.allStatuses')}
            options={COMPLAINT_STATUSES}
            label={(v) => k(`status.${v}`)}
            onChange={(status) => setSearch({ status })}
          />
          <FilterSelect
            value={search.officer}
            allLabel={k('list.allOfficers')}
            options={officers.map((o) => o.officer.id)}
            label={officerName}
            onChange={(officer) => setSearch({ officer })}
          />
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: total })}
          </span>
        </div>
        {chips.length > 0 && <FilterChips chips={chips} onClearAll={clear} />}
        <SelectionBar count={sel.selected.size} onClear={sel.clear}>
          {can.assign && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAssigning(true)}
            >
              {k('list.assign')}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => download([...sel.selected].join(','))}
          >
            {k('exportXlsx')}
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
        ) : rows.length === 0 ? (
          <NoResults
            icon={MessageCircle}
            title={k('list.empty')}
            text={k('list.emptyHint')}
            onClear={search.tab || chips.length ? clear : undefined}
          />
        ) : (
          <>
            <ComplaintTable
              rows={rows}
              selected={sel.selected}
              onToggle={sel.toggle}
              onToggleAll={(on) =>
                sel.toggleAll(
                  rows.map((r) => r.id),
                  on
                )
              }
            />
            <ListPager
              page={page}
              pageSize={PAGE_SIZE}
              shown={rows.length}
              total={total}
              onPage={(p) =>
                navigate({ search: (s) => ({ ...s, page: p }), replace: true })
              }
            />
          </>
        )}
      </section>
      <AssignDialog
        open={assigning}
        ids={[...sel.selected]}
        target={k('dialog.assignMany', { n: sel.selected.size })}
        onClose={() => setAssigning(false)}
        onDone={sel.clear}
      />
    </div>
  )
}
