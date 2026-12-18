import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ClipboardList, Download, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { FilterChips } from '@/modules/common/components/filter-chips'
import { FilterSelect } from '@/modules/common/components/filter-select'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { useGeoOptions } from '@/modules/geo/api/queries'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { auditsApi } from '../api/client'
import { useAuditOptions, useAudits } from '../api/queries'
import { AuditTable } from '../components/audit-table'
import { AUDIT_TABS, type AuditListSearch } from '../model/types'

const ALL = 'all'
const TABS = [ALL, ...AUDIT_TABS] as const
const PAGE_SIZE = 20

/** ການກວດສອບ (design `Aud_List`): verdict tabs, search / province / auditor, the audit table. */
export function AuditsListPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const search = useSearch({ from: '/_app/audits/list' })
  const navigate = useNavigate({ from: '/audits/list' })
  const setSearch = (patch: Partial<AuditListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const canManage = useCan('audits.manage')
  const provinces = useGeoOptions('PROVINCE').data ?? []
  const auditors = useAuditOptions('').data?.auditors ?? []
  const q = useDebounce(search.q ?? '', 300)
  const page = search.page ?? 1
  const filters = {
    tab: search.tab,
    q: q || undefined,
    province_id: search.province,
    lead_id: search.lead,
  }
  const list = useAudits({
    ...filters,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const counts = list.data?.counts
  const provinceName = (id: string) =>
    provinces.find((p) => p.id === id)?.name_lo ?? id
  const auditorName = (id: string) =>
    auditors.find((a) => a.id === id)?.name ?? id
  const clear = () =>
    setSearch({
      tab: undefined,
      q: undefined,
      province: undefined,
      lead: undefined,
    })
  const chips = [
    search.q && {
      label: k('list.chipQ', { value: search.q }),
      onRemove: () => setSearch({ q: undefined }),
    },
    search.province && {
      label: k('list.chipProvince', { value: provinceName(search.province) }),
      onRemove: () => setSearch({ province: undefined }),
    },
    search.lead && {
      label: k('list.chipLead', { value: auditorName(search.lead) }),
      onRemove: () => setSearch({ lead: undefined }),
    },
  ].filter((c) => !!c)

  const exportRows = () =>
    auditsApi
      .exportXlsx(filters)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('list.title')}
        description={k('list.description', {
          total: counts?.all ?? 0,
          wait: counts?.WAIT ?? 0,
          non: counts?.NON ?? 0,
        })}
        actions={
          <>
            <Button variant="outline" onClick={exportRows}>
              <Download className="mr-2 size-4" />
              {k('export')}
            </Button>
            {canManage && (
              <Button asChild>
                <Link to="/audits/new">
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
              tab: v === ALL ? undefined : (v as AuditListSearch['tab']),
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
            value={search.province}
            allLabel={k('list.allProvinces')}
            options={provinces.map((p) => p.id)}
            label={provinceName}
            onChange={(province) => setSearch({ province })}
          />
          <FilterSelect
            value={search.lead}
            allLabel={k('list.allAuditors')}
            options={auditors.map((a) => a.id)}
            label={auditorName}
            onChange={(lead) => setSearch({ lead })}
          />
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: total })}
          </span>
        </div>
        {chips.length > 0 && <FilterChips chips={chips} onClearAll={clear} />}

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
            icon={ClipboardList}
            title={k('list.empty')}
            text={k('list.emptyHint')}
            onClear={search.tab || chips.length ? clear : undefined}
          />
        ) : (
          <>
            <AuditTable rows={rows} canManage={canManage} />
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
    </div>
  )
}
