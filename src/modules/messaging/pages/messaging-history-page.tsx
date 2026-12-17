import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, Inbox, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { CountTabs } from '@/modules/common/components/count-tabs'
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
import { messagingApi } from '../api/client'
import { useMessagesQuery } from '../api/queries'
import { FixRecipientDialog } from '../components/fix-recipient-dialog'
import { MessageTable } from '../components/message-table'
import { MessagingNav } from '../components/messaging-nav'
import { useRetry } from '../hooks/use-retry'
import {
  CATEGORIES,
  CHANNELS,
  DATE_FILTERS,
  type HistorySearch,
  MESSAGE_TABS,
} from '../model/types'

const PAGE_SIZE = 20

/** ການແຈ້ງເຕືອນ ▸ ປະຫວັດການສົ່ງ: tabs by status, search, category / channel / date filters, export. */
export function MessagingHistoryPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const search = useSearch({ from: '/_app/messaging/history/' })
  const navigate = useNavigate({ from: '/messaging/history/' })
  const setSearch = (patch: Partial<HistorySearch>) => {
    void navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  }
  const canSend = useCan('messaging.send')
  const retry = useRetry()
  const q = useDebounce(search.q ?? '', 300) || undefined
  const page = search.page ?? 1
  const filters = {
    q,
    category: search.category,
    channel: search.channel,
    date: search.date,
  }
  const list = useMessagesQuery({
    ...filters,
    tab: search.tab ?? 'all',
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const total = list.data?.total ?? 0

  const chips: FilterChip[] = [
    search.q && {
      label: k('history.chipSearch', { value: search.q }),
      onRemove: () => setSearch({ q: undefined }),
    },
    search.category && {
      label: k('history.chipCategory', {
        value: k(`categoryShort.${search.category}`),
      }),
      onRemove: () => setSearch({ category: undefined }),
    },
    search.channel && {
      label: k('history.chipChannel', {
        value: k(`channel.${search.channel}`),
      }),
      onRemove: () => setSearch({ channel: undefined }),
    },
    search.date && {
      label: k('history.chipDate', { value: k(`history.date.${search.date}`) }),
      onRemove: () => setSearch({ date: undefined }),
    },
  ].filter((c): c is FilterChip => !!c)
  const clearAll = () =>
    setSearch({
      q: undefined,
      category: undefined,
      channel: undefined,
      date: undefined,
      tab: undefined,
    })

  const exportRows = () =>
    messagingApi
      .exportXlsx({ ...filters, tab: search.tab ?? 'all' })
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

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
      return chips.length ? (
        <NoResults
          icon={Inbox}
          title={k('history.notFoundTitle')}
          text={k('history.notFound')}
          onClear={clearAll}
        />
      ) : (
        <NoResults
          icon={Inbox}
          title={k('history.emptyTitle')}
          text={k('dashboard.emptyText')}
        />
      )
    return (
      <>
        <MessageTable
          items={list.data?.items ?? []}
          canSend={canSend}
          onRetry={retry.one}
        />
        <ListPager
          page={page}
          pageSize={PAGE_SIZE}
          shown={list.data?.items.length ?? 0}
          total={total}
          onPage={(p) =>
            navigate({ search: (x) => ({ ...x, page: p }), replace: true })
          }
        />
      </>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('history.title')}
        description={k('history.description')}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportRows}>
              <Download className="mr-2 size-4" />
              {k('export')}
            </Button>
            {canSend && (
              <Button asChild>
                <Link to="/messaging/new">
                  <Plus className="mr-2 size-4" />
                  {k('create')}
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <MessagingNav />
      <section className="overflow-hidden rounded-lg border bg-card">
        <CountTabs
          label={k('history.title')}
          value={search.tab ?? 'all'}
          onChange={(v) => setSearch({ tab: v === 'all' ? undefined : v })}
          tabs={MESSAGE_TABS.map((tab) => ({
            value: tab,
            label: k(`history.tab.${tab}`),
            count: list.data?.counts[tab],
          }))}
        />
        <div className="flex flex-wrap items-center gap-2 p-3">
          <div className="min-w-56 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('history.search')}
            />
          </div>
          <FilterSelect
            value={search.category}
            allLabel={k('history.allCategories')}
            options={CATEGORIES}
            label={(c) => k(`categoryShort.${c}`)}
            onChange={(category) => setSearch({ category })}
          />
          <FilterSelect
            value={search.channel}
            allLabel={k('history.allChannels')}
            options={CHANNELS}
            label={(c) => k(`channel.${c}`)}
            onChange={(channel) => setSearch({ channel })}
          />
          <FilterSelect
            value={search.date}
            allLabel={k('history.allDates')}
            options={DATE_FILTERS}
            label={(d) => k(`history.date.${d}`)}
            onChange={(date) => setSearch({ date })}
          />
          <span className="ml-auto text-muted-foreground text-sm">
            {k('history.found', { count: total })}
          </span>
        </div>
        <FilterChips chips={chips} onClearAll={clearAll} />
        {body()}
      </section>
      <FixRecipientDialog
        key={retry.fixing?.id}
        message={retry.fixing}
        onClose={retry.closeFix}
      />
    </div>
  )
}
