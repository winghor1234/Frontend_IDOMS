import { useNavigate, useSearch } from '@tanstack/react-router'
import { History } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useDebounce } from '@/core/hooks/use-debounce'
import {
  type FilterChip,
  FilterChips,
} from '@/modules/common/components/filter-chips'
import { FilterSelect } from '@/modules/common/components/filter-select'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useImportHistory } from '../api/queries'
import { JobDetailDialog } from '../components/job-detail-dialog'
import { JobTable } from '../components/job-table'
import {
  type HistorySearch,
  IMPORT_TYPES,
  type JobListItem,
  RESULTS,
} from '../model/types'

const PAGE_SIZE = 20

/** /imports/history?q&type&result&page — every import of the department. */
export function ImportHistoryPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const search = useSearch({ from: '/_app/imports/history' })
  const navigate = useNavigate({ from: '/imports/history' })
  const setSearch = (patch: Partial<HistorySearch>) => {
    void navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  }
  const [viewing, setViewing] = useState<JobListItem | null>(null)
  const q = useDebounce(search.q ?? '', 300) || undefined
  const page = search.page ?? 1
  const list = useImportHistory({
    q,
    type: search.type,
    result: search.result,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const total = list.data?.total ?? 0

  const chips: FilterChip[] = [
    search.q && {
      label: k('historyPage.chipSearch', { value: search.q }),
      onRemove: () => setSearch({ q: undefined }),
    },
    search.type && {
      label: k('historyPage.chipType', { value: k(`type.${search.type}`) }),
      onRemove: () => setSearch({ type: undefined }),
    },
    search.result && {
      label: k('historyPage.chipResult', {
        value: k(`result.${search.result}`),
      }),
      onRemove: () => setSearch({ result: undefined }),
    },
  ].filter((c): c is FilterChip => !!c)
  const clearAll = () =>
    setSearch({ q: undefined, type: undefined, result: undefined })

  const body = () => {
    if (list.isLoading) return <LoadingState />
    if (list.isError)
      return (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => list.refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      )
    if (total === 0)
      return (
        <NoResults
          icon={History}
          title={k('historyPage.emptyTitle')}
          text={k('historyPage.emptyText')}
          onClear={chips.length ? clearAll : undefined}
        />
      )
    return (
      <>
        <JobTable items={list.data?.items ?? []} onView={setViewing} />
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
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('historyPage.title')}
        description={k('historyPage.description')}
      />
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 p-3">
          <div className="min-w-56 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('historyPage.search')}
            />
          </div>
          <FilterSelect
            value={search.type}
            allLabel={k('historyPage.allTypes')}
            options={IMPORT_TYPES}
            label={(x) => k(`type.${x}`)}
            onChange={(type) => setSearch({ type })}
          />
          <FilterSelect
            value={search.result}
            allLabel={k('historyPage.allResults')}
            options={RESULTS}
            label={(x) => k(`result.${x}`)}
            onChange={(result) => setSearch({ result })}
          />
          <span className="ml-auto text-muted-foreground text-sm">
            {k('historyPage.found', { count: total })}
          </span>
        </div>
        <FilterChips chips={chips} onClearAll={clearAll} />
        {body()}
      </section>
      <JobDetailDialog job={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}
