import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, Plus, Wallet } from 'lucide-react'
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
import { kip } from '@/modules/common/model/constants'
import { BANKS } from '@/modules/projects/model/types'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { paymentsApi } from '../api/client'
import { usePaymentsQuery } from '../api/queries'
import { PaymentTable } from '../components/payment-table'
import {
  PAYMENT_CHANNELS,
  PAYMENT_STATUSES,
  type PaymentListSearch,
} from '../model/types'

const ALL = 'all'
const TABS = [ALL, ...PAYMENT_STATUSES] as const
const PAGE_SIZE = 20

/** ການຊຳລະ (design `Fin` payments): status tabs, search / method / bank, the table. */
export function PaymentsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const search = useSearch({ from: '/_app/finance/payments/' })
  const navigate = useNavigate({ from: '/finance/payments/' })
  const setSearch = (patch: Partial<PaymentListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const canRecord = useCan('payments.record')
  const q = useDebounce(search.q ?? '', 300)
  const page = search.page ?? 1
  const filters = {
    status: search.tab,
    q: q || undefined,
    channel: search.channel,
    bank: search.bank,
  }
  const list = usePaymentsQuery({
    ...filters,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const filtered = Boolean(
    search.q || search.channel || search.bank || search.tab
  )

  const exportRows = () =>
    paymentsApi
      .exportXlsx(filters)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('paymentsTitle')}
        description={k('paymentsDescription')}
        actions={
          <>
            <Button variant="outline" onClick={exportRows}>
              <Download className="mr-2 size-4" />
              {k('exportExcel')}
            </Button>
            {canRecord && (
              <Button asChild>
                <Link to="/finance/record">
                  <Plus className="mr-2 size-4" />
                  {k('record.title')}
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
              tab: v === ALL ? undefined : (v as PaymentListSearch['tab']),
            })
          }
          tabs={TABS.map((v) => ({
            value: v,
            label: v === ALL ? k('allStatuses') : k(`paymentStatus.${v}`),
            count: list.data?.counts[v] ?? (list.data ? 0 : undefined),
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
          <div className="w-44">
            <SimpleSelect
              value={search.channel ?? ALL}
              onChange={(v) =>
                setSearch({
                  channel:
                    v === ALL ? undefined : (v as PaymentListSearch['channel']),
                })
              }
              options={[
                { value: ALL, label: k('allChannels') },
                ...PAYMENT_CHANNELS.map((c) => ({
                  value: c,
                  label: k(`channel.${c}`),
                })),
              ]}
            />
          </div>
          <div className="w-40">
            <SimpleSelect
              value={search.bank ?? ALL}
              onChange={(v) =>
                setSearch({
                  bank:
                    v === ALL ? undefined : (v as PaymentListSearch['bank']),
                })
              }
              options={[
                { value: ALL, label: k('allBanks') },
                ...BANKS.map((b) => ({ value: b, label: b.replace('_', ' ') })),
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: total, amount: kip(list.data?.amount ?? 0) })}
          </span>
        </div>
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
            icon={Wallet}
            title={k('notFoundTitle')}
            text={k('notFound')}
            onClear={
              filtered
                ? () =>
                    setSearch({
                      tab: undefined,
                      q: undefined,
                      channel: undefined,
                      bank: undefined,
                    })
                : undefined
            }
          />
        ) : (
          <>
            <PaymentTable items={rows} />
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
