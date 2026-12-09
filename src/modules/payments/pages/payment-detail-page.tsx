import { Link, useParams } from '@tanstack/react-router'
import { FileQuestion } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { formatDate } from '@/core/utils/date'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy, kip } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { usePaymentQuery } from '../api/queries'
import {
  methodLabel,
  PaymentActions,
  PaymentStatusChip,
  VerifiedDialog,
} from '../components/payment-actions'
import type { Payment } from '../model/types'

/** One payment — redesign `detail`: summary, what it pays for, and the next step aside. */
export function PaymentDetailPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const { paymentId } = useParams({ from: '/_app/finance/payments/$paymentId' })
  const { data: p, isLoading, isError, refetch } = usePaymentQuery(paymentId)
  const [verified, setVerified] = useState<Payment | null>(null)

  if (isLoading) return <LoadingState />
  if (isError || !p)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )

  const first = p.obligations[0]

  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/finance/payments"
        listLabel={k('paymentsTitle')}
        current={p.code}
        backLabel={k('backToPayments')}
        title={
          <>
            {k('paymentCode', { code: p.code })}
            <PaymentStatusChip status={p.status} />
          </>
        }
        sub={
          <>
            {p.company.name}
            {first ? ` · ${first.code}` : ''}
            {p.recorded_by
              ? ` · ${k('recordedBy', { name: p.recorded_by.name })}`
              : ''}
          </>
        }
        actions={
          first && (
            <Button asChild variant="outline">
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: first.id }}
              >
                {k('viewObligation')}
              </Link>
            </Button>
          )
        }
      />

      {p.status === 'NEED_EVIDENCE' && p.reject_reason && (
        <Banner tone="warn" icon={FileQuestion}>
          {k('askedEvidence', { reason: p.reject_reason })}
        </Banner>
      )}

      <SummaryStrip
        cells={[
          { label: k('detail.amount'), value: kip(p.amount) },
          { label: k('detail.paidDate'), value: dmy(p.paid_date) },
          { label: k('detail.method'), value: methodLabel(t, p) },
          { label: k('detail.reference'), value: p.bank_reference ?? '—' },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {k('detail.allocation')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {p.obligations.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-start justify-between gap-2 border-b pb-3 last:border-b-0 last:pb-0"
              >
                <div>
                  <Link
                    to="/obligations/$obligationId"
                    params={{ obligationId: o.id }}
                    className="font-medium text-primary"
                  >
                    {o.code}
                  </Link>{' '}
                  · {o.type}
                  <small className="block text-muted-foreground">
                    {o.project.code} · {o.project.name}
                  </small>
                </div>
                <b className="tabular-nums">{kip(o.amount)}</b>
              </div>
            ))}
            {p.note && (
              <p className="m-0 text-muted-foreground">
                {k('detail.note')}: {p.note}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary border-l-4">
          <CardHeader>
            <CardTitle className="text-base">{k('detail.next')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <NextStep p={p} onVerified={setVerified} />
          </CardContent>
        </Card>
      </div>
      <VerifiedDialog payment={verified} onClose={() => setVerified(null)} />
    </div>
  )
}

function NextStep({
  p,
  onVerified,
}: {
  p: Payment
  onVerified: (p: Payment) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const canVerify = useCan('payments.verify')
  const first = p.obligations[0]

  if (p.status === 'VERIFIED')
    return (
      <p className="m-0">
        {k('detail.verified', { no: p.receipt_no })}
        {p.verified_by && p.verified_at && (
          <small className="block text-muted-foreground">
            {p.verified_by.name} · {formatDate(p.verified_at)}
          </small>
        )}
      </p>
    )
  if (p.status !== 'PENDING_VERIFY')
    return (
      <p className="m-0 text-muted-foreground">{k('detail.backToTracking')}</p>
    )
  if (!canVerify)
    return <p className="m-0 text-muted-foreground">{k('waitingFinance')}</p>
  return (
    <>
      <p className="m-0 text-muted-foreground">{k('detail.checkHint')}</p>
      <PaymentActions
        p={{
          ...p,
          recorded_by: p.recorded_by?.id ?? null,
          company: p.company.name,
          obligation: first ? `${first.code} · ${first.type}` : p.code,
        }}
        onVerified={onVerified}
      />
    </>
  )
}
