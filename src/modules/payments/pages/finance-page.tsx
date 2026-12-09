import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { kip } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useFinanceSummaryQuery, usePaymentsQuery } from '../api/queries'
import { PaymentTable } from '../components/payment-table'

/** ການເງິນ — redesign overview: three clickable totals and the verify queue (oldest first). */
export function FinancePage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const summary = useFinanceSummaryQuery()
  const queue = usePaymentsQuery({
    status: 'PENDING_VERIFY',
    sort: 'created_at',
    order: 'asc',
    limit: 100,
  })
  const s = summary.data

  return (
    <div className="space-y-6">
      <PageHeader title={k('title')} description={k('description')} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Tile
          to="/finance/payments"
          label={k('kpi.waiting')}
          value={kip(s?.waiting.amount ?? 0)}
          note={k('kpi.checkHint', { count: s?.waiting.count ?? 0 })}
          className="text-(--tone-violet)"
        />
        <Tile
          to="/finance/receipts"
          label={k('kpi.received')}
          value={kip(s?.received.amount ?? 0)}
          note={k('kpi.receipts', { count: s?.received.count ?? 0 })}
        />
        <Tile
          to="/obligations/track"
          label={k('kpi.outstanding')}
          value={kip(s?.outstanding.amount ?? 0)}
          note={k('kpi.outstandingHint', {
            count: s?.outstanding.count ?? 0,
          })}
          className="text-(--tone-bad)"
        />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 font-bold text-lg">{k('queue')}</h2>
          <Button asChild variant="outline" size="sm">
            <Link to="/finance/payments">{k('allPayments')}</Link>
          </Button>
        </div>
        {queue.isLoading ? (
          <LoadingState />
        ) : queue.isError ? (
          <EmptyState
            title={t('modules.common.loadError')}
            action={
              <Button onClick={() => queue.refetch()}>
                {t('modules.common.retry')}
              </Button>
            }
          />
        ) : queue.data?.items.length ? (
          <PaymentTable items={queue.data.items} />
        ) : (
          <EmptyState title={k('queueDone')} description={k('queueEmpty')} />
        )}
      </section>
    </div>
  )
}

function Tile({
  to,
  label,
  value,
  note,
  className,
}: {
  to: '/finance/payments' | '/finance/receipts' | '/obligations/track'
  label: string
  value: string
  note: string
  className?: string
}) {
  return (
    <Link
      to={to}
      className="flex flex-col rounded-lg border bg-card px-4 py-3.5 text-inherit no-underline transition-colors hover:border-primary"
    >
      <span className="font-medium text-muted-foreground text-sm">{label}</span>
      <strong
        className={cn(
          'font-bold text-[28px] tabular-nums leading-tight',
          className
        )}
      >
        {value}
      </strong>
      <span className="text-muted-foreground text-xs">{note}</span>
    </Link>
  )
}
