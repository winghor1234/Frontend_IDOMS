import { useParams, useSearch } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { VerifiedDialog } from '@/modules/payments/components/payment-actions'
import type { Payment } from '@/modules/payments/model/types'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useObligationQuery } from '../api/queries'
import { DetailHeader } from '../components/detail-header'
import { DetailTabs } from '../components/detail-tabs'
import { NextStepCard } from '../components/next-step-card'
import { ApprovalCard } from '../components/obligation-cards'
import { WorkPathAside } from '../components/work-path'
import { STAGE_COUNT } from '../model/types'

/**
 * One obligation — the redesign's detail pattern: header + summary bar, the next step,
 * then tabs (details / payments / reminders / history) beside the work path (320px).
 */
export function ObligationDetailPage() {
  const { t } = useTranslation()
  const { obligationId } = useParams({
    from: '/_app/obligations/$obligationId/',
  })
  const {
    data: o,
    isLoading,
    isError,
    refetch,
  } = useObligationQuery(obligationId)
  const { act } = useSearch({ from: '/_app/obligations/$obligationId/' })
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
    <div className="space-y-5">
      <DetailHeader o={o} />
      <NextStepCard o={o} open={act} onVerified={setVerified} />
      <ApprovalCard o={o} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <DetailTabs o={o} />
        <WorkPathAside o={o} current={stage} />
      </div>
      <VerifiedDialog payment={verified} onClose={() => setVerified(null)} />
    </div>
  )
}
