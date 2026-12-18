import { Link } from '@tanstack/react-router'
import { BarChart3, MessageCircle, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { KpiCard, type KpiTone } from '@/modules/common/components/kpi-card'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useComplaintSummary } from '../api/queries'
import {
  BusinessesCard,
  CategoryCard,
  OfficersCard,
  PipelineCard,
  UrgentCard,
} from '../components/overview-cards'
import { useAbilities } from '../hooks/use-abilities'
import type { ComplaintSummary, ListTab } from '../model/types'

/** ພາບລວມຄຳຮ້ອງທຸກ (design `Cmp`): KPIs that open the list, pipeline, urgent, categories, workload. */
export function ComplaintsOverviewPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const can = useAbilities()
  const summary = useComplaintSummary()
  const s = summary.data
  const total = s ? Object.values(s.counts).reduce((a, b) => a + b, 0) : 0
  const create = can.manage && (
    <Button asChild>
      <Link to="/complaints/new">
        <Plus className="mr-2 size-4" />
        {k('create')}
      </Link>
    </Button>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('overview.title')}
        description={k('overview.description', { date: dmy(todayIso()) })}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/complaints/report">
                <BarChart3 className="mr-2 size-4" />
                {k('overview.report')}
              </Link>
            </Button>
            {create}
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
      ) : total === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState
            icon={<MessageCircle className="size-6" />}
            title={k('overview.empty')}
            description={k('overview.emptyHint')}
            action={create}
          />
        </div>
      ) : (
        <>
          <Kpis s={s} />
          <PipelineCard s={s} />
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4">
              <UrgentCard s={s} />
              <CategoryCard s={s} />
            </div>
            <aside className="space-y-4">
              <OfficersCard s={s} />
              <BusinessesCard s={s} />
            </aside>
          </div>
        </>
      )}
    </div>
  )
}

/** Four tiles; each opens the list on its tab. */
function Kpis({ s }: { s: ComplaintSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.overview',
  })
  const tiles: {
    tab: ListTab
    label: string
    value: number
    note: string
    tone: KpiTone
  }[] = [
    {
      tab: 'open',
      label: k('kpiOpen'),
      value: s.open,
      note: k('kpiOpenNote'),
      tone: 'ink',
    },
    {
      tab: 'unassigned',
      label: k('kpiUnassigned'),
      value: s.unassigned,
      note: k('kpiUnassignedNote'),
      tone: 'warn',
    },
    {
      tab: 'late',
      label: k('kpiLate'),
      value: s.late,
      note: k('kpiLateNote'),
      tone: 'bad',
    },
    {
      tab: 'done',
      label: k('kpiDone'),
      value: s.done,
      note:
        s.avg_days === null
          ? k('kpiDoneNoteNone')
          : k('kpiDoneNote', { n: s.avg_days }),
      tone: 'accent',
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((x, i) => (
        <Link
          key={x.tab}
          to="/complaints/list"
          search={{ tab: x.tab }}
          className="text-left"
        >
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
  )
}
