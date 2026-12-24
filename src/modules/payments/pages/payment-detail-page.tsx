import { Link, useParams } from '@tanstack/react-router'
import {
  Award,
  CheckCircle2,
  FileQuestion,
  Receipt,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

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
import { EvidenceCard } from '../components/evidence-card'
import { MatchCard } from '../components/match-card'
import { PaymentLog } from '../components/payment-log'
import { PaymentNextStep } from '../components/payment-next-step'
import {
  methodLabel,
  PaymentStatusChip,
} from '../components/payment-status-chip'
import { coveredLabel } from '../model/finance.rules'
import type { Payment, PaymentDetail } from '../model/types'

/** One payment (design `Fin` detail): slip + amount check | next step + history. */
export function PaymentDetailPage() {
  const { t } = useTranslation()
  const { paymentId } = useParams({ from: '/_app/finance/payments/$paymentId' })
  const { data: p, isLoading, refetch } = usePaymentQuery(paymentId)
  if (isLoading) return <LoadingState />
  if (!p)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )
  return <PaymentView key={p.id} p={p} />
}

function PaymentView({ p }: { p: PaymentDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const [verified, setVerified] = useState<Payment | null>(null)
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
        sub={[
          p.company.name,
          p.obligations.length &&
            coveredLabel(p.obligations.map((o) => o.code)),
          p.recorded_by && k('recordedBy', { name: p.recorded_by.name }),
        ]
          .filter(Boolean)
          .join(' · ')}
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

      <StatusBanner p={p} verified={verified} />

      <SummaryStrip
        cells={[
          { label: k('detail.amount'), value: kip(p.amount) },
          { label: k('detail.paidDate'), value: dmy(p.paid_date) },
          { label: k('detail.method'), value: methodLabel(t, p) },
          {
            label: k(`detail.referenceBy.${p.channel}`),
            value: p.bank_reference ?? '—',
          },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <EvidenceCard evidence={p.evidence} />
          {p.obligations.map((o) => (
            <MatchCard key={o.id} p={p} o={o} />
          ))}
          {p.note && (
            <p className="m-0 text-muted-foreground text-sm">
              {k('detail.note')}: {p.note}
            </p>
          )}
        </div>
        <aside className="space-y-4">
          <Card className="border-primary border-l-4">
            <CardHeader>
              <CardTitle className="text-base">{k('detail.next')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              <PaymentNextStep p={p} onVerified={setVerified} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{k('detail.history')}</CardTitle>
            </CardHeader>
            <CardContent>
              <PaymentLog log={p.log} />
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

/** Just verified (receipt + certificate next) / rejected (why) / asked for more evidence. */
function StatusBanner({
  p,
  verified,
}: {
  p: PaymentDetail
  verified: Payment | null
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  if (verified) {
    const closed = verified.obligations.every((o) => o.status === 'CLOSED')
    return (
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1">
          <Banner tone="ok" icon={CheckCircle2}>
            {k(closed ? 'done.closed' : 'done.partial', {
              no: verified.receipt_no,
            })}
          </Banner>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/finance/receipts/$paymentId" params={{ paymentId: p.id }}>
            <Receipt className="mr-1.5 size-4" />
            {k('viewReceipt')}
          </Link>
        </Button>
        {closed && (
          <Button asChild size="sm">
            <Link to="/certificates" search={{ q: p.obligations[0]?.code }}>
              <Award className="mr-1.5 size-4" />
              {k('done.toCertificate')}
            </Link>
          </Button>
        )}
      </div>
    )
  }
  if (p.status === 'REJECTED')
    return (
      <Banner tone="bad" icon={XCircle}>
        {k('rejectedBanner', { reason: p.reject_reason ?? '—' })}
      </Banner>
    )
  if (p.status === 'NEED_EVIDENCE')
    return (
      <Banner tone="warn" icon={FileQuestion}>
        {k('askedEvidence', { reason: p.reject_reason ?? '—' })}
      </Banner>
    )
  return null
}
