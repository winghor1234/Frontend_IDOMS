import { Link, useParams } from '@tanstack/react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { DetailTitle } from '@/modules/common/components/detail-title'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { usePaymentQuery } from '../api/queries'
import { ReceiptDoc } from '../components/receipt-doc'

/** One issued receipt, ready to print (design `Fin` receipt doc). */
export function ReceiptPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const { paymentId } = useParams({ from: '/_app/finance/receipts/$paymentId' })
  const { data: p, isLoading, refetch } = usePaymentQuery(paymentId)
  if (isLoading) return <LoadingState />
  if (!p?.receipt_no || !p.verified_at)
    return (
      <EmptyState
        title={p ? k('receiptMissing') : t('modules.common.loadError')}
        action={
          p ? (
            <Button asChild variant="outline">
              <Link to="/finance/payments/$paymentId" params={{ paymentId }}>
                {k('openPayment')}
              </Link>
            </Button>
          ) : (
            <Button onClick={() => refetch()}>
              {t('modules.common.retry')}
            </Button>
          )
        }
      />
    )
  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <DetailTitle
          listTo="/finance/receipts"
          listLabel={k('receiptsTitle')}
          current={p.receipt_no}
          backLabel={k('receiptsTitle')}
          title={k('receiptTitle', { no: p.receipt_no })}
          actions={
            <>
              <Button asChild variant="outline">
                <Link to="/finance/payments/$paymentId" params={{ paymentId }}>
                  <ArrowLeft className="mr-2 size-4" />
                  {k('openPayment')}
                </Link>
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="mr-2 size-4" />
                {k('print')}
              </Button>
            </>
          }
        />
      </div>
      <ReceiptDoc
        p={p}
        receiptNo={p.receipt_no}
        date={p.verified_at}
        printable
      />
    </div>
  )
}
