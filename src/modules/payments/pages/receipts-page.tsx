import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, Printer, Receipt } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { errorText } from '@/modules/common/api/errors'
import { SimpleSelect } from '@/modules/common/components/field'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { paymentsApi } from '../api/client'
import { usePaymentsQuery } from '../api/queries'
import { coveredLabel, recentMonths } from '../model/finance.rules'
import type { ReceiptListSearch } from '../model/types'

const ALL = 'all'
const PAGE_SIZE = 20

/** ໃບຮັບເງິນ (design `Fin` receipts): issued when finance verifies a payment, newest first. */
export function ReceiptsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const search = useSearch({ from: '/_app/finance/receipts/' })
  const navigate = useNavigate({ from: '/finance/receipts/' })
  const setSearch = (patch: Partial<ReceiptListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const q = useDebounce(search.q ?? '', 300)
  const page = search.page ?? 1
  const filters = {
    status: 'VERIFIED' as const,
    q: q || undefined,
    verified_month: search.month,
  }
  const list = usePaymentsQuery({
    ...filters,
    sort: 'verified_at',
    order: 'desc',
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const monthName = (m: string) =>
    `${t(`modules.periods.month.${Number(m.slice(5))}`)} ${m.slice(0, 4)}`

  const exportRows = () =>
    paymentsApi
      .exportXlsx(filters)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('receiptsTitle')}
        description={k('receiptsDescription')}
        actions={
          <Button variant="outline" onClick={exportRows}>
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
              placeholder={k('receiptSearch')}
            />
          </div>
          <div className="w-44">
            <SimpleSelect
              value={search.month ?? ALL}
              onChange={(v) => setSearch({ month: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('allMonths') },
                ...recentMonths(todayIso(), 12).map((m) => ({
                  value: m,
                  label: monthName(m),
                })),
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('receiptsFound', {
              count: total,
              amount: kip(list.data?.amount ?? 0),
            })}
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
            icon={Receipt}
            title={k('receiptsNone')}
            text={k('receiptsNoneHint')}
            onClear={
              search.q || search.month
                ? () => setSearch({ q: undefined, month: undefined })
                : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b text-left text-muted-foreground text-xs">
                  <tr>
                    <th className="px-4 py-2 font-medium">
                      {k('table.receiptNo')}
                    </th>
                    <th className="px-4 py-2 font-medium">
                      {k('table.payer')}
                    </th>
                    <th className="px-4 py-2 font-medium">
                      {k('table.obligation')}
                    </th>
                    <th className="px-4 py-2 font-medium">
                      {k('table.issued')}
                    </th>
                    <th className="px-4 py-2 text-right font-medium">
                      {k('table.received')}
                    </th>
                    <th className="px-4 py-2">
                      <span className="sr-only">{k('table.open')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className="border-b last:border-b-0">
                      <td className="px-4 py-3">
                        <Link
                          to="/finance/receipts/$paymentId"
                          params={{ paymentId: p.id }}
                          className="font-semibold text-primary tabular-nums"
                        >
                          {p.receipt_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{p.company.name}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {coveredLabel(p.obligations.map((o) => o.code))}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {dmy(p.verified_at)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {kip(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link
                            to="/finance/receipts/$paymentId"
                            params={{ paymentId: p.id }}
                          >
                            <Printer className="mr-1.5 size-4" />
                            {k('view')}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ListPager
              page={page}
              pageSize={PAGE_SIZE}
              shown={rows.length}
              total={total}
              onPage={(n) =>
                navigate({ search: (s) => ({ ...s, page: n }), replace: true })
              }
            />
          </>
        )}
      </section>
    </div>
  )
}
