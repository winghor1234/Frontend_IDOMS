import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PillButton } from '@/modules/common/components/pills'
import { useListControls } from '@/modules/common/hooks/use-list-controls'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { usePaymentsQuery } from '../api/queries'
import { PaymentTable } from '../components/payment-table'
import { PaymentToolbar } from '../components/payment-toolbar'
import {
  PAYMENT_STATUSES,
  type PaymentSortField,
  type PaymentStatus,
} from '../model/types'

/** ການຊຳລະ — every recorded payment, filtered by status (redesign `payments`). */
export function PaymentsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const list = useListControls<PaymentSortField>('created_at', 'desc')
  const [status, setStatus] = useState<PaymentStatus | 'all'>('all')
  const { data, isLoading, isError, refetch } = usePaymentsQuery({
    ...list.query,
    status: status === 'all' ? undefined : status,
    limit: 100,
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title={k('paymentsTitle')}
        description={k('paymentsDescription')}
      />
      <div className="flex flex-wrap gap-1.5">
        {(['all', ...PAYMENT_STATUSES] as const).map((s) => (
          <PillButton
            key={s}
            pressed={status === s}
            onClick={() => setStatus(s)}
          >
            {s === 'all' ? k('allStatuses') : k(`paymentStatus.${s}`)}
          </PillButton>
        ))}
      </div>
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
        <PaymentTable items={data.items} />
      ) : (
        <EmptyState title={k('notFound')} />
      )}
    </div>
  )
}
