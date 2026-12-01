import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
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
import { dmy } from '../model/constants'
import { kip } from '../model/obligation-types'
import type { Payment } from '../model/payment-types'

/** ການເງິນ — prototype `finV0`: KPIs, the verify queue, the receipts. */
export function FinancePage() {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.finance.${s}`, o)
  const summary = useFinanceSummaryQuery()
  const queue = usePaymentsQuery({ status: 'PENDING_VERIFY', limit: 100 })
  const receipts = usePaymentsQuery({ status: 'VERIFIED', limit: 50 })
  const [verified, setVerified] = useState<Payment | null>(null)

  if (queue.isLoading) return <LoadingState />
  if (queue.isError)
    return (
      <EmptyState
        title={t('modules.projects.common.loadError')}
        action={
          <Button onClick={() => queue.refetch()}>
            {t('modules.projects.common.retry')}
          </Button>
        }
      />
    )

  const s = summary.data
  const kpis = [
    {
      key: 'waiting',
      v: s?.waiting,
      sub: k('kpi.items', { count: s?.waiting.count ?? 0 }),
      tone: 'border-primary bg-primary text-primary-foreground',
    },
    {
      key: 'received',
      v: s?.received,
      sub: k('kpi.receipts', { count: s?.received.count ?? 0 }),
      tone: '',
    },
    {
      key: 'outstanding',
      v: s?.outstanding,
      sub: k('kpi.items', { count: s?.outstanding.count ?? 0 }),
      tone: 'text-red-700 dark:text-red-400',
    },
  ] as const

  return (
    <div className="space-y-6">
      <PageHeader title={k('title')} description={k('description')} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((x) => (
          <div key={x.key} className={cn('rounded-xl border p-4', x.tone)}>
            <small className="block opacity-80">{k(`kpi.${x.key}`)}</small>
            <strong className="block text-xl">{kip(x.v?.amount ?? 0)}</strong>
            <span className="text-sm opacity-80">{x.sub}</span>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="m-0 font-bold text-lg">{k('queue')}</h2>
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
            {k('queueEmpty')}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="m-0 font-bold text-lg">{k('receipts')}</h2>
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
              {k('receiptsEmpty')}
            </div>
          )}
        </div>
      </section>

      <VerifiedDialog payment={verified} onClose={() => setVerified(null)} />
    </div>
  )
}
