import { Link, useSearch } from '@tanstack/react-router'
import { BarChart3, History, Plus, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { KpiCard, type KpiTone } from '@/modules/common/components/kpi-card'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useAuditSummary } from '../api/queries'
import {
  FindingsCard,
  LoadCard,
  MixCard,
  NonCompliantCard,
  ThresholdsCard,
  UpcomingCard,
} from '../components/overview-cards'
import type { AuditSummary, AuditTab } from '../model/types'

/** ພາບລວມການປະຕິບັດຕາມ (design `Aud`): KPIs that open the list, the mix, findings, upcoming visits. */
export function AuditsOverviewPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const { year: y } = useSearch({ from: '/_app/audits/' })
  const year = y ?? new Date().getFullYear()
  const canManage = useCan('audits.manage')
  const summary = useAuditSummary(year)
  const s = summary.data

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('overview.title')}
        description={k('overview.description', { year })}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/reports/view" search={{ kind: 'COMPLIANCE' }}>
                <BarChart3 className="mr-2 size-4" />
                {k('overview.reports')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/audits/history">
                <History className="mr-2 size-4" />
                {k('overview.history')}
              </Link>
            </Button>
            {canManage && (
              <Button asChild>
                <Link to="/audits/new">
                  <Plus className="mr-2 size-4" />
                  {k('create')}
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
      ) : s.total === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState
            icon={<ShieldCheck className="size-6" />}
            title={k('overview.empty')}
            description={k('overview.emptyHint')}
            action={
              <div className="flex gap-2">
                <Button asChild variant="outline">
                  <Link to="/audits/criteria">{k('overview.seeCriteria')}</Link>
                </Button>
                {canManage && (
                  <Button asChild>
                    <Link to="/audits/new">{k('create')}</Link>
                  </Button>
                )}
              </div>
            }
          />
        </div>
      ) : (
        <>
          <Kpis s={s} />
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4">
              <MixCard s={s} />
              <NonCompliantCard rows={s.non_compliant} />
              <FindingsCard s={s} />
            </div>
            <aside className="space-y-4">
              <UpcomingCard rows={s.upcoming} />
              <LoadCard s={s} />
              <ThresholdsCard s={s} />
            </aside>
          </div>
        </>
      )}
    </div>
  )
}

/** Five tiles; each opens the list on its verdict (the average opens the history). */
function Kpis({ s }: { s: AuditSummary }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const t = s.thresholds
  const tiles: { tab: AuditTab; note: string; tone: KpiTone }[] = [
    { tab: 'OK', note: `≥ ${t.ok_min}%`, tone: 'accent' },
    { tab: 'PARTIAL', note: `${t.partial_min}–${t.ok_min - 1}%`, tone: 'warn' },
    { tab: 'NON', note: `< ${t.partial_min}%`, tone: 'bad' },
    { tab: 'WAIT', note: k('overview.waitNote'), tone: 'ink' },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <Link to="/audits/history" className="text-left">
        <KpiCard
          label={k('overview.average')}
          value={s.average === null ? '—' : `${s.average}%`}
          note={k('overview.assessed', { n: s.assessed })}
          tone="ink"
          highlight
        />
      </Link>
      {tiles.map((x) => (
        <Link
          key={x.tab}
          to="/audits/list"
          search={{ tab: x.tab }}
          className="text-left"
        >
          <KpiCard
            label={k(`verdict.${x.tab}`)}
            value={s.counts[x.tab]}
            note={x.note}
            tone={x.tone}
          />
        </Link>
      ))}
    </div>
  )
}
