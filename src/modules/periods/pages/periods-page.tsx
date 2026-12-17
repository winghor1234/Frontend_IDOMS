import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { BellRing, CalendarDays, Clock, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { SimpleSelect } from '@/modules/common/components/field'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { usePeriods } from '../api/queries'
import { PeriodTable } from '../components/period-table'
import {
  PERIOD_STATUSES,
  type PeriodListSearch,
  type PeriodTab,
  PLAN_FREQUENCIES,
} from '../model/types'

const ALL = 'all'

/** ງວດ ແລະກຳນົດຊຳລະ (design `Per` list): status tabs, search / year / cycle, the period table. */
export function PeriodsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const search = useSearch({ from: '/_app/periods/' })
  const navigate = useNavigate({ from: '/periods/' })
  const setSearch = (patch: Partial<PeriodListSearch>) =>
    navigate({ search: (s) => ({ ...s, ...patch }), replace: true })
  const canManage = useCan('periods.manage')
  const q = useDebounce(search.q ?? '', 300)
  const list = usePeriods({
    status: search.tab,
    q: q || undefined,
    year: search.year,
    frequency: search.cycle,
  })
  const rows = list.data?.items ?? []
  const counts = list.data?.counts
  const year = Number(todayIso().slice(0, 4))
  const filtered = Boolean(
    search.q || search.year || search.cycle || search.tab
  )
  const tabs: PeriodTab[] = [ALL, ...PERIOD_STATUSES]

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/periods/annual">
                <CalendarDays className="mr-2 size-4" />
                {k('annual')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/periods/calendar">
                <Clock className="mr-2 size-4" />
                {k('calendar')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/messaging/settings">
                <BellRing className="mr-2 size-4" />
                {k('reminders.open')}
              </Link>
            </Button>
            {canManage && (
              <Button asChild>
                <Link to="/periods/new">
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
          label={k('tabsLabel')}
          value={search.tab ?? ALL}
          onChange={(v) => setSearch({ tab: v === ALL ? undefined : v })}
          tabs={tabs.map((v) => ({
            value: v,
            label: k(`tab.${v}`),
            count: counts?.[v],
          }))}
        />
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('search')}
            />
          </div>
          <div className="w-32">
            <SimpleSelect
              value={search.year ? String(search.year) : ALL}
              onChange={(v) =>
                setSearch({ year: v === ALL ? undefined : Number(v) })
              }
              options={[
                { value: ALL, label: k('allYears') },
                ...[year + 1, year, year - 1].map((y) => ({
                  value: String(y),
                  label: String(y),
                })),
              ]}
            />
          </div>
          <div className="w-36">
            <SimpleSelect
              value={search.cycle ?? ALL}
              onChange={(v) => setSearch({ cycle: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('allCycles') },
                ...PLAN_FREQUENCIES.map((f) => ({
                  value: f,
                  label: k(`cycle.${f}`),
                })),
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: rows.length })}
          </span>
        </div>

        {list.isLoading ? (
          <LoadingState />
        ) : list.isError ? (
          <EmptyState
            title={k('loadError')}
            description={k('loadErrorHint')}
            action={
              <Button onClick={() => list.refetch()}>
                {t('modules.common.retry')}
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          <NoResults
            icon={CalendarDays}
            title={k('empty')}
            text={k('emptyHint')}
            onClear={
              filtered
                ? () =>
                    setSearch({
                      tab: undefined,
                      q: undefined,
                      year: undefined,
                      cycle: undefined,
                    })
                : undefined
            }
          />
        ) : (
          <>
            <PeriodTable rows={rows} />
            <div className="border-t px-4 py-2.5 text-muted-foreground text-sm">
              {k('shown', { count: rows.length })}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
