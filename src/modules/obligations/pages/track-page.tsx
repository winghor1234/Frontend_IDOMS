import { Link } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cn } from '@/core/utils/cn'
import { KPI_VALUE } from '@/modules/common/components/kpi-card'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { obligationsApi } from '../api/client'
import { useObligationsQuery } from '../api/queries'
import { ChaseActions } from '../components/chase-actions'
import { FollowUpMeta } from '../components/follow-ups-card'
import { ObligationStatusChip } from '../components/obligation-status-chip'
import { daysBetween } from '../model/detail.rules'
import {
  matchesTrack,
  TRACK_FILTERS,
  type TrackFilter,
  trackTotals,
} from '../model/track.rules'
import type { ObligationListItem, ObligationListParams } from '../model/types'

/** The chase list, most urgent first (the tiles filter it on the client). */
const TRACK_LIST = {
  track: true,
  sort: 'due_date',
  order: 'asc',
  limit: 200,
} as const satisfies ObligationListParams

/** ຕິດຕາມ ແລະທວງ — notified, unpaid obligations, most urgent first (redesign `track`). */
export function TrackPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.track',
  })
  const [filter, setFilter] = useState<TrackFilter>('all')
  const [exporting, setExporting] = useState(false)
  const { data, isLoading, isError, refetch } = useObligationsQuery(TRACK_LIST)
  const today = todayIso()
  const all = data?.items ?? []
  const totals = trackTotals(all, today)
  const rows = all.filter((o) => matchesTrack(filter, o, today))

  async function exportRows() {
    setExporting(true)
    try {
      await obligationsApi.exportXlsx(
        TRACK_LIST,
        rows.map((o) => o.id)
      )
    } catch {
      toast.error(t('modules.common.loadError'))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button
            variant="outline"
            disabled={exporting || rows.length === 0}
            onClick={exportRows}
          >
            <Download className="mr-2 size-4" />
            {t('modules.obligations.list.export')}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TRACK_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'flex flex-col rounded-lg border bg-card px-4 py-3 text-left transition-colors hover:border-primary',
              filter === f && 'border-primary bg-(--brand-soft)'
            )}
          >
            <span className="text-muted-foreground text-sm">
              {k(`kpi.${f}`)}
            </span>
            <strong
              className={cn(
                KPI_VALUE,
                (f === 'late' || f === 'escalated') && 'text-(--tone-bad)',
                f === 'soon' && 'text-(--tone-warn)'
              )}
            >
              {totals[f].count}
            </strong>
            <span className="text-muted-foreground text-xs tabular-nums">
              {kip(totals[f].amount)}
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState
          title={k('loadError')}
          action={
            <Button onClick={() => refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState title={k('empty')} description={k('emptyHint')} />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          {rows.map((o) => (
            <TrackRow key={o.id} o={o} today={today} />
          ))}
        </div>
      )}
    </div>
  )
}

function TrackRow({ o, today }: { o: ObligationListItem; today: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.track',
  })
  const d = daysBetween(today, o.due_date)
  const last = o.follow_up.last
  return (
    <div className="grid grid-cols-1 items-center gap-3 border-b px-4 py-3 last:border-b-0 lg:grid-cols-[1.4fr_1fr_1.6fr_auto]">
      <div className="min-w-0">
        <Link
          to="/obligations/$obligationId"
          params={{ obligationId: o.id }}
          className="font-medium text-primary"
        >
          {o.company.name}
        </Link>
        <small className="block text-muted-foreground">
          {o.code} · {o.project.name}
        </small>
        {o.contact && (
          <small className="block text-muted-foreground">
            {[o.contact.name, o.contact.phone].filter(Boolean).join(' · ')}
          </small>
        )}
      </div>
      <div>
        <b className="tabular-nums">{kip(o.balance)}</b>
        <small className="block text-muted-foreground">
          {k('dueOn', { date: dmy(o.due_date) })}
        </small>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <Chip tone={d < 0 ? 'bad' : d <= 14 ? 'warn' : 'muted'}>
            {d < 0 ? k('late', { n: -d }) : k('left', { n: d })}
          </Chip>
          <ObligationStatusChip status={o.status} />
        </div>
      </div>
      <div className="min-w-0 text-sm">
        {last ? (
          <>
            <p className="m-0 line-clamp-2">{last.result}</p>
            <small className="text-muted-foreground">
              <FollowUpMeta f={last} /> ·{' '}
              {k('followUps', { n: o.follow_up.count })}
            </small>
          </>
        ) : (
          <span className="text-muted-foreground">{k('noFollowUp')}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <ChaseActions o={o} size="sm" />
        <Button asChild variant="outline" size="sm">
          <Link to="/obligations/$obligationId" params={{ obligationId: o.id }}>
            {k('open')}
          </Link>
        </Button>
      </div>
    </div>
  )
}
