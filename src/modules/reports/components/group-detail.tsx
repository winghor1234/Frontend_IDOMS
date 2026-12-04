import { Link } from '@tanstack/react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { KpiCard } from '@/modules/common/components/kpi-card'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, kip } from '@/modules/common/model/constants'
import { ObligationStatusChip } from '@/modules/obligations/components/obligation-status-chip'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useCollectionDetailQuery } from '../api/queries'
import type {
  CollectionCompany,
  CollectionParams,
  ReportGroupBy,
} from '../model/types'
import {
  Amounts,
  MoneyBar,
  maxTotal,
  useGroupLabel,
  widthOf,
} from './money-bar'

/** One group (prototype `repV`): its companies, each with its obligations. */
export function GroupDetail({
  params,
  groupKey,
  title,
  onBack,
}: {
  params: CollectionParams
  groupKey: string
  title: string
  onBack: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const q = useCollectionDetailQuery({ ...params, key: groupKey })
  const d = q.data
  const other: ReportGroupBy = params.group === 'sector' ? 'province' : 'sector'

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> {k('back')}
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> {k('print')}
        </Button>
      </div>
      <PageHeader
        title={title}
        description={`${k(`by.${params.group}`)} · ${k('companiesN', { count: d?.totals.companies ?? 0 })}`}
      />
      {q.isLoading ? (
        <LoadingState />
      ) : !d ? (
        <EmptyState title={t('modules.common.loadError')} />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            <KpiCard label={k('kpi.paid')} value={kip(d.totals.paid)} />
            <KpiCard
              tone="info"
              label={k('kpi.pending')}
              value={kip(d.totals.pending)}
            />
            <KpiCard
              tone="bad"
              label={k('kpi.outstanding')}
              value={kip(d.totals.outstanding)}
            />
            <KpiCard
              tone="warn"
              label={k('kpi.chased')}
              value={k('companiesN', { count: d.totals.chased_companies })}
            />
          </div>
          {d.companies.map((c) => (
            <CompanyCard
              key={c.company.id}
              c={c}
              other={other}
              width={widthOf(c.total, maxTotal(d.companies))}
            />
          ))}
        </>
      )}
    </>
  )
}

function CompanyCard({
  c,
  other,
  width,
}: {
  c: CollectionCompany
  other: ReportGroupBy
  width: number
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const label = useGroupLabel()

  return (
    <div className="break-inside-avoid rounded-2xl border bg-card p-4 shadow-(--e2)">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <b>{c.company.name}</b>
          <div className="text-muted-foreground text-sm">
            {k(`otherLabel.${other}`)}: {label(other, c.other)} · TIN{' '}
            {c.company.tin} ·{' '}
            {k('obligationsN', { count: c.obligations.length })}
          </div>
        </div>
        <Chip tone={c.chased ? 'warn' : 'muted'}>
          {c.chased ? k('chased') : k('notChased')}
        </Chip>
      </div>
      <MoneyBar m={c} width={width} />
      <Amounts m={c} />
      {c.obligations.map((o) => (
        <div
          key={o.id}
          className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t pt-2.5"
        >
          <div className="text-sm">
            {o.code} · {o.type}
            {o.last_action && (
              <small className="block text-muted-foreground">
                {k('last')}:{' '}
                {t(`modules.obligations.historyAction.${o.last_action}`, {
                  defaultValue: o.last_action,
                })}
                {o.last_at ? ` · ${dmy(o.last_at.slice(0, 10))}` : ''}
              </small>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <ObligationStatusChip status={o.status} />
            <b className="text-primary">{kip(o.amount)}</b>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="print:hidden"
            >
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: o.id }}
              >
                {k('viewObligation')}
              </Link>
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
