import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, History, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { SimpleSelect } from '@/modules/common/components/field'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { extensionsApi } from '../api/client'
import { useExtensions } from '../api/queries'
import { ExtensionTable } from '../components/extension-table'
import {
  EXTENSION_TABS,
  EXTENSION_TYPES,
  type ExtensionListSearch,
} from '../model/types'

const ALL = 'all'
const TABS = [ALL, ...EXTENSION_TABS] as const
const PAGE_SIZE = 20

/** ຄຳຮ້ອງເລື່ອນ / ຜ່ອນຜັນ (design `Per_Extensions`): status tabs, search / type, the request table. */
export function ExtensionsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions',
  })
  const search = useSearch({ from: '/_app/extensions/' })
  const navigate = useNavigate({ from: '/extensions/' })
  const setSearch = (patch: Partial<ExtensionListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const canRequest = useCan('obligations.manage')
  const q = useDebounce(search.q ?? '', 300)
  const page = search.page ?? 1
  const filters = { status: search.tab, q: q || undefined, type: search.type }
  const list = useExtensions({
    ...filters,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const filtered = Boolean(search.q || search.type || search.tab)

  const exportRows = () =>
    extensionsApi
      .exportXlsx(filters)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <>
            <Button variant="outline" onClick={exportRows}>
              <Download className="mr-2 size-4" />
              {k('export')}
            </Button>
            {canRequest && (
              <Button asChild>
                <Link to="/extensions/new">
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
          onChange={(v) =>
            setSearch({
              tab: v === ALL ? undefined : (v as ExtensionListSearch['tab']),
            })
          }
          tabs={TABS.map((v) => ({
            value: v,
            label: k(`tab.${v}`),
            count: list.data?.counts[v],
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
          <div className="w-40">
            <SimpleSelect
              value={search.type ?? ALL}
              onChange={(v) =>
                setSearch({
                  type:
                    v === ALL ? undefined : (v as ExtensionListSearch['type']),
                })
              }
              options={[
                { value: ALL, label: k('allTypes') },
                ...EXTENSION_TYPES.map((v) => ({
                  value: v,
                  label: k(`type.${v}`),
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
            icon={History}
            title={k('empty')}
            text={k('emptyHint')}
            onClear={
              filtered
                ? () =>
                    setSearch({ tab: undefined, q: undefined, type: undefined })
                : undefined
            }
          />
        ) : (
          <>
            <ExtensionTable rows={rows} />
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
