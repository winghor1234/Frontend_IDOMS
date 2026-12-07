import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { KpiCard } from '@/modules/common/components/kpi-card'
import {
  ListToolbar,
  SearchInput,
  SortSelect,
} from '@/modules/common/components/list-toolbar'
import { useListControls } from '@/modules/common/hooks/use-list-controls'
import { dmy, kip } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { useFinanceSummaryQuery, usePaymentsQuery } from '../api/queries'
import {
  methodLabel,
  PaymentActions,
  VerifiedDialog,
} from '../components/payment-actions'
import {
  PAYMENT_SORT_FIELDS,
  type Payment,
  type PaymentSortField,
} from '../model/types'

/** ການເງິນ — prototype `finV0`: KPIs, the verify queue, the receipts. */
export function FinancePage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const summary = useFinanceSummaryQuery()
  // The verify queue reads oldest first (fair order); receipts newest first.
  const queueList = useListControls<PaymentSortField>('created_at', 'asc')
  const receiptList = useListControls<PaymentSortField>('verified_at', 'desc')
  const queue = usePaymentsQuery({
    ...queueList.query,
    status: 'PENDING_VERIFY',
    limit: 100,
  })
  const receipts = usePaymentsQuery({
    ...receiptList.query,
    status: 'VERIFIED',
    limit: 50,
  })
  const [verified, setVerified] = useState<Payment | null>(null)

  if (queue.isLoading) return <LoadingState />
  if (queue.isError)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => queue.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )

  const s = summary.data

  return (
    <div className="space-y-6">
      <PageHeader title={k('title')} description={k('description')} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          highlight
          label={k('kpi.waiting')}
          value={kip(s?.waiting.amount ?? 0)}
          note={k('kpi.items', { count: s?.waiting.count ?? 0 })}
        />
        <KpiCard
          tone="ink"
          label={k('kpi.received')}
          value={kip(s?.received.amount ?? 0)}
          note={k('kpi.receipts', { count: s?.received.count ?? 0 })}
        />
        <KpiCard
          tone="bad"
          label={k('kpi.outstanding')}
          value={kip(s?.outstanding.amount ?? 0)}
          note={k('kpi.items', { count: s?.outstanding.count ?? 0 })}
        />
      </div>

      <section className="space-y-3">
        <h2 className="m-0 font-bold text-lg">{k('queue')}</h2>
        <PaymentToolbar list={queueList} />
        {queue.data?.items.length ? (
          queue.data.items.map((p) => {
            const o = p.obligations[0]
            return (
              <Card key={p.id}>
                <CardContent className="space-y-3 pt-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <b>{p.company.name}</b>
                      <div className="text-muted-foreground text-sm">
                        {o?.code} · {o?.type} · {methodLabel(t, p)} ·{' '}
                        {dmy(p.paid_date)}
                        {p.bank_reference ? ` · ${p.bank_reference}` : ''}
                      </div>
                      {p.recorded_by && (
                        <small className="text-muted-foreground">
                          {p.code} ·{' '}
                          {k('recordedBy', { name: p.recorded_by.name })}
                        </small>
                      )}
                    </div>
                    <strong className="text-lg text-primary">
                      {kip(p.amount)}
                    </strong>
                  </div>
                  <PaymentActions
                    p={{
                      ...p,
                      recorded_by: p.recorded_by?.id ?? null,
                      company: p.company.name,
                      obligation: o ? `${o.code} · ${o.type}` : p.code,
                    }}
                    onVerified={setVerified}
                    extra={
                      o && (
                        <Button asChild variant="outline">
                          <Link
                            to="/obligations/$obligationId"
                            params={{ obligationId: o.id }}
                          >
                            {k('viewObligation')}
                          </Link>
                        </Button>
                      )
                    }
                  />
                </CardContent>
              </Card>
            )
          })
        ) : (
          <div className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
            {queueList.isFiltered ? k('notFound') : k('queueEmpty')}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="m-0 font-bold text-lg">{k('receipts')}</h2>
        <PaymentToolbar list={receiptList} />
        <div className="overflow-hidden rounded-xl border">
          {receipts.data?.items.length ? (
            receipts.data.items.map((p) => (
              <div
                key={p.id}
                className="grid grid-cols-1 gap-1 border-b px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[1fr_1.5fr_1fr_auto] sm:items-center"
              >
                <b>{p.receipt_no}</b>
                <span>{p.company.name}</span>
                <span className="text-muted-foreground">
                  {p.obligations[0]?.code} ·{' '}
                  {p.verified_at ? dmy(p.verified_at.slice(0, 10)) : ''}
                </span>
                <span className="font-bold sm:text-right">{kip(p.amount)}</span>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-muted-foreground">
              {receiptList.isFiltered ? k('notFound') : k('receiptsEmpty')}
            </div>
          )}
        </div>
      </section>

      <VerifiedDialog payment={verified} onClose={() => setVerified(null)} />
    </div>
  )
}

function PaymentToolbar({
  list,
}: {
  list: ReturnType<typeof useListControls<PaymentSortField>>
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  return (
    <ListToolbar>
      <SearchInput
        value={list.search}
        onChange={list.setSearch}
        placeholder={k('search')}
      />
      <SortSelect
        sort={list.sort}
        order={list.order}
        options={PAYMENT_SORT_FIELDS.map((f) => ({
          value: f,
          label: k(`sort.${f}`),
        }))}
        onSort={list.setSort}
        onOrder={list.setOrder}
      />
    </ListToolbar>
  )
}
