import { Link, useParams } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { Stepper } from '@/modules/common/components/stepper'
import { VerifiedDialog } from '@/modules/payments/components/payment-actions'
import type { Payment } from '@/modules/payments/model/types'
import { RemindersCard } from '@/modules/reminders/components/reminders-card'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useObligationQuery } from '../api/queries'
import { DetailsCard } from '../components/details-card'
import { NextStepCard } from '../components/next-step-card'
import {
  ApprovalCard,
  HistoryCard,
  ObjectionsCard,
  PaymentsCard,
} from '../components/obligation-cards'
import { ObligationStatusChip } from '../components/obligation-status-chip'
import { STAGE_COUNT, STAGES } from '../model/types'

/** One obligation — prototype `detail`: stage bar, next-step card, history, details. */
export function ObligationDetailPage() {
  const { t } = useTranslation()
  const { obligationId } = useParams({
    from: '/_app/obligations/$obligationId',
  })
  const {
    data: o,
    isLoading,
    isError,
    refetch,
  } = useObligationQuery(obligationId)
  const [verified, setVerified] = useState<Payment | null>(null)

  if (isLoading) return <LoadingState />
  if (isError || !o)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )

  const stage =
    o.stage === null ? -1 : o.status === 'CLOSED' ? STAGE_COUNT : o.stage

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/obligations">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('modules.obligations.back')}
        </Link>
      </Button>

      <div>
        <h1 className="m-0 font-bold text-2xl">{o.company.name}</h1>
        <p className="mt-1 mb-0 flex flex-wrap items-center gap-1.5 text-muted-foreground">
          {o.code} · {o.type.name} · <ObligationStatusChip status={o.status} />
          {o.auto && <Chip tone="accent">{t('modules.obligations.auto')}</Chip>}
        </p>
      </div>

      <Stepper
        steps={STAGES.map((s) => t(`modules.obligations.stage.${s}`))}
        current={stage}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <NextStepCard o={o} onVerified={setVerified} />
          <ApprovalCard o={o} />
          <HistoryCard o={o} />
        </div>
        <div className="space-y-5">
          <DetailsCard o={o} />
          {o.objections.length > 0 && <ObjectionsCard o={o} />}
          <RemindersCard o={o} />
          {o.payments.length > 0 && <PaymentsCard o={o} />}
        </div>
      </div>
      <VerifiedDialog payment={verified} onClose={() => setVerified(null)} />
    </div>
  )
}
