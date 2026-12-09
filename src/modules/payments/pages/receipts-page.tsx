import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { useListControls } from '@/modules/common/hooks/use-list-controls'
import { dmy, kip } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { usePaymentsQuery } from '../api/queries'
import { PaymentToolbar } from '../components/payment-toolbar'
import type { PaymentSortField } from '../model/types'

const COLS = 'md:grid-cols-[1fr_1.5fr_1fr_0.8fr_1fr]'

/** ໃບຮັບເງິນ — issued when finance verifies a payment, newest first. */
export function ReceiptsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const list = useListControls<PaymentSortField>('verified_at', 'desc')
  const { data, isLoading, isError, refetch } = usePaymentsQuery({
    ...list.query,
    status: 'VERIFIED',
    limit: 100,
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title={k('receiptsTitle')}
        description={k('receiptsDescription')}
      />
      <PaymentToolbar list={list} />
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      ) : data?.items.length ? (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div
            className={`hidden gap-3 bg-muted/60 px-4 py-2 font-semibold text-muted-foreground text-xs md:grid ${COLS}`}
          >
            <div>{k('table.receiptNo')}</div>
            <div>{k('table.payer')}</div>
            <div>{k('table.obligation')}</div>
            <div>{k('table.issued')}</div>
            <div className="text-right">{k('table.received')}</div>
          </div>
          {data.items.map((p) => (
            <div
              key={p.id}
              className={`grid grid-cols-2 items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0 ${COLS}`}
            >
              <Link
                to="/finance/payments/$paymentId"
                params={{ paymentId: p.id }}
                className="font-semibold text-primary"
              >
                {p.receipt_no}
              </Link>
              <span>{p.company.name}</span>
              <span>{p.obligations[0]?.code ?? '—'}</span>
              <span>{dmy(p.verified_at)}</span>
              <b className="tabular-nums md:text-right">{kip(p.amount)}</b>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title={list.isFiltered ? k('notFound') : k('receiptsNone')}
          description={list.isFiltered ? undefined : k('receiptsNoneHint')}
        />
      )}
    </div>
  )
}
