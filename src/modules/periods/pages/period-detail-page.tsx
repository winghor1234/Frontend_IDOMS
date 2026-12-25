import { Link, useParams } from '@tanstack/react-router'
import { Info, Lock, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'
import { usePeriod, usePeriodWrite } from '../api/queries'
import { DeadlineList } from '../components/deadline-list'
import { PeriodAside } from '../components/period-aside'
import { PeriodBizTable } from '../components/period-biz-table'
import { PeriodLog } from '../components/period-log'
import { PeriodStatusChip } from '../components/period-status-chip'
import { deadlines, paidPct, timeLeft } from '../model/period.rules'
import type { PeriodDetail } from '../model/types'

/** One payment period (design `Per_Detail`): header, summary bar, tabs beside the progress aside. */
export function PeriodDetailPage() {
  const { t } = useTranslation()
  const { periodId } = useParams({ from: '/_app/periods/$periodId/' })
  const { data: p, isLoading, isError, refetch } = usePeriod(periodId)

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

  return (
    <div className="space-y-5">
      <PeriodHeader p={p} />
      {p.status === 'draft' && (
        <Banner tone="info" icon={Info}>
          {t('modules.periods.detail.draftBanner')}
        </Banner>
      )}
      <PeriodSummary p={p} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PeriodTabs p={p} />
        <PeriodAside p={p} />
      </div>
    </div>
  )
}

function PeriodHeader({ p }: { p: PeriodDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const canManage = useCan('periods.manage')
  const write = usePeriodWrite()
  const [asking, setAsking] = useState(false)
  const closable = canManage && p.plan.status === 'ACTIVE' && !p.closed_at

  const close = () =>
    write.mutate(
      { kind: 'close', id: p.id },
      {
        onSuccess: () => {
          setAsking(false)
          toast.success(k('detail.closed'))
        },
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )

  return (
    <>
      <DetailTitle
        listTo="/periods"
        listLabel={k('title')}
        current={p.code}
        backLabel={t('modules.common.back')}
        title={
          <>
            {p.name} <PeriodStatusChip status={p.status} />
          </>
        }
        sub={`${p.code} · ${k(`cycle.${p.frequency}`)} · ${dmy(p.period_start)} – ${dmy(p.period_end)} · ${k('detail.plan', { name: p.plan.name })}`}
        actions={
          canManage && (
            <>
              <Button asChild variant="outline">
                <Link to="/periods/$periodId/edit" params={{ periodId: p.id }}>
                  <Pencil className="mr-2 size-4" />
                  {k('detail.edit')}
                </Link>
              </Button>
              {closable && (
                <Button variant="outline" onClick={() => setAsking(true)}>
                  <Lock className="mr-2 size-4" />
                  {k('detail.close')}
                </Button>
              )}
            </>
          )
        }
      />
      <ConfirmDialog
        open={asking}
        title={k('detail.closeTitle', { name: p.name })}
        text={k('detail.closeText', { n: p.left })}
        confirm={k('detail.close')}
        danger
        busy={write.isPending}
        onCancel={() => setAsking(false)}
        onConfirm={close}
      />
    </>
  )
}

function PeriodSummary({ p }: { p: PeriodDetail }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const left = timeLeft(p, todayIso())
  return (
    <SummaryStrip
      cells={[
        { label: k('detail.due'), value: dmy(p.due_date) },
        {
          label: k('detail.time'),
          value: k(`time.${left.kind}`, { n: left.days }),
          className: left.tone,
        },
        { label: k('detail.businesses'), value: p.covered },
        {
          label: k('detail.paid'),
          value: k('detail.paidPct', { paid: p.paid, pct: paidPct(p) }),
        },
        { label: k('detail.expected'), value: kip(p.expected) },
        { label: k('detail.received'), value: kip(p.received) },
      ]}
    />
  )
}

function PeriodTabs({ p }: { p: PeriodDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.detail',
  })
  return (
    <Tabs defaultValue="biz" className="min-w-0">
      <TabsList className="flex-wrap">
        <TabsTrigger value="biz">
          {k('tabBiz')} ({p.obligations.length})
        </TabsTrigger>
        <TabsTrigger value="deadlines">{k('tabDeadlines')}</TabsTrigger>
        <TabsTrigger value="log">{k('tabLog')}</TabsTrigger>
      </TabsList>
      <TabsContent value="biz" className="rounded-lg border bg-card">
        <PeriodBizTable rows={p.obligations} />
      </TabsContent>
      <TabsContent value="deadlines" className="rounded-lg border bg-card">
        <DeadlineList items={deadlines(p, p.plan, todayIso())} />
      </TabsContent>
      <TabsContent value="log" className="rounded-lg border bg-card">
        <PeriodLog rows={p.log} />
      </TabsContent>
    </Tabs>
  )
}
