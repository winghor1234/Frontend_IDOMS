import { Link, useSearch } from '@tanstack/react-router'
import {
  BarChart3,
  ClipboardCheck,
  Inbox,
  type LucideIcon,
  Plus,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { authStore } from '@/core/auth/auth-store'
import { cn } from '@/core/utils/cn'
import { KpiCard } from '@/modules/common/components/kpi-card'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { type Persona, personaOf } from '@/modules/common/model/persona'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useDashboardSummary, useDashboardTasks } from '../api/queries'
import {
  CollectionCard,
  ComplianceCard,
  EmptyBoard,
  UpcomingCard,
  UrgentCard,
} from '../components/dashboard-cards'
import { PipelineCard } from '../components/pipeline-card'
import { useKpis } from '../hooks/use-kpis'
import type { DashboardSummary } from '../model/types'

const URGENT = 4

/** Each persona's main button (design `who[persona][3]`); the executive has none. */
const PRIMARY: Partial<Record<Persona, { to: string; icon: LucideIcon }>> = {
  admin: { to: '/projects/register', icon: Plus },
  officer: { to: '/obligations/new', icon: Plus },
  approver: { to: '/approvals', icon: ClipboardCheck },
  finance: { to: '/finance/record', icon: Wallet },
  auditor: { to: '/audits/new', icon: Plus },
  complaint: { to: '/complaints/new', icon: Plus },
}

/** ໜ້າຫຼັກ (design `Dash`): greeting, the persona's KPIs, the pipeline, urgent work and the money / compliance cards. */
export function OverviewPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  const name = authStore((s) => s.user?.name ?? s.user?.username ?? '')
  const permissions = authStore((s) => s.permissions)
  const persona = personaOf((c) => permissions.includes(c))
  const summary = useDashboardSummary()
  const tasks = useDashboardTasks()
  const s = summary.data
  const primary = PRIMARY[persona]
  const today = todayIso()
  const scope = [
    s?.branch ?? k('allBranches'),
    persona === 'exec' && k('readOnly'),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('hello', { name })}
        description={`${k(`weekday.${new Date(today).getUTCDay()}`)} ${dmy(today)} · ${scope}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/dashboard/tasks">
                <Inbox className="mr-2 size-4" />
                {k('myTasks', { count: tasks.data?.counts.all ?? 0 })}
              </Link>
            </Button>
            {primary ? (
              <Button asChild>
                <Link to={primary.to}>
                  <primary.icon className="mr-2 size-4" />
                  {k(`primary.${persona}`)}
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to="/reports">
                  <BarChart3 className="mr-2 size-4" />
                  {k('openReports')}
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
      ) : s.businesses === 0 ? (
        <EmptyBoard canRegister={permissions.includes('projects.manage')} />
      ) : (
        <Board
          s={s}
          persona={persona}
          urgent={(tasks.data?.items ?? []).slice(0, URGENT)}
        />
      )}
    </div>
  )
}

function Board({
  s,
  persona,
  urgent,
}: {
  s: DashboardSummary
  persona: Persona
  urgent: NonNullable<ReturnType<typeof useDashboardTasks>['data']>['items']
}) {
  const kpis = useKpis(persona, s)
  const { stage } = useSearch({ from: '/_app/dashboard/' })
  return (
    <>
      <div
        className={cn(
          'grid grid-cols-2 gap-3',
          kpis.length > 4 ? 'sm:grid-cols-3 lg:grid-cols-5' : 'lg:grid-cols-4'
        )}
      >
        {kpis.map((x, i) => (
          <Link key={x.id} to={x.to} search={x.search} className="text-left">
            <KpiCard
              label={x.label}
              value={x.value}
              note={x.note}
              tone={x.tone}
              highlight={i === 0}
            />
          </Link>
        ))}
      </div>
      {s.obligations && (
        <PipelineCard stages={s.obligations.stages} open={stage} />
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <UrgentCard tasks={urgent} />
          {s.payments && <CollectionCard p={s.payments} />}
        </div>
        <aside className="space-y-4">
          {s.obligations && <UpcomingCard items={s.obligations.upcoming} />}
          {s.audits && <ComplianceCard a={s.audits} />}
        </aside>
      </div>
    </>
  )
}
