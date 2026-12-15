import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Plus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { kip, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { paymentsApi } from '../api/client'
import { useFinanceSummaryQuery, usePaymentsQuery } from '../api/queries'
import { AgingCard } from '../components/aging-card'
import { CollectionBars } from '../components/collection-bars'
import { FinanceTile } from '../components/finance-tile'
import { VerifyQueue } from '../components/verify-queue'

/** ການເງິນ (design `Fin` overview): three totals, the monthly bars, aging, and the verify queue. */
export function FinancePage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const canRecord = useCan('payments.record')
  const summary = useFinanceSummaryQuery()
  const queue = usePaymentsQuery({
    status: 'PENDING_VERIFY',
    sort: 'created_at',
    order: 'asc',
    limit: 20,
  })
  const s = summary.data
  const month = t(`modules.periods.month.${Number(todayIso().slice(5, 7))}`)

  const exportAll = () =>
    paymentsApi
      .exportXlsx({})
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description', {
          date: todayIso().split('-').reverse().join('/'),
        })}
        actions={
          <>
            <Button variant="outline" onClick={exportAll}>
              <Download className="mr-2 size-4" />
              {k('export')}
            </Button>
            {canRecord && (
              <Button asChild>
                <Link to="/finance/record">
                  <Plus className="mr-2 size-4" />
                  {k('record.title')}
                </Link>
              </Button>
            )}
          </>
        }
      />

      {summary.isLoading ? (
        <LoadingState />
      ) : !s ? (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => summary.refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FinanceTile
              to="/finance/payments"
              search={{ tab: 'PENDING_VERIFY' }}
              icon={Clock}
              label={k('kpi.waiting')}
              value={kip(s.waiting.amount)}
              note={k('kpi.checkHint', { count: s.waiting.count })}
              className="text-(--tone-violet)"
            />
            <FinanceTile
              to="/finance/receipts"
              search={{ month: todayIso().slice(0, 7) }}
              icon={CheckCircle2}
              label={k('kpi.receivedMonth', { month })}
              value={kip(s.received_month.amount)}
              note={k('kpi.receipts', { count: s.received_month.count })}
              className="text-(--tone-ok)"
            />
            <FinanceTile
              to="/obligations/track"
              icon={AlertTriangle}
              label={k('kpi.outstanding')}
              value={kip(s.outstanding.amount)}
              note={k('kpi.outstandingHint', { count: s.outstanding.count })}
              className="text-(--tone-bad)"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <CollectionBars months={s.months} />
            <AgingCard aging={s.aging} />
          </div>
        </>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{k('queue')}</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link to="/finance/payments">{k('allPayments')}</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {queue.isLoading ? (
            <LoadingState />
          ) : (
            <VerifyQueue items={queue.data?.items ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
