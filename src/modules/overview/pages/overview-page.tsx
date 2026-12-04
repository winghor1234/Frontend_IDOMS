import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { KpiCard, type KpiTone } from '@/modules/common/components/kpi-card'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { PipelineCard, ShortcutTile } from '../components/pipeline-card'
import { TodoRow } from '../components/todo-row'
import { useOverview } from '../hooks/use-overview'

interface Kpi {
  label: string
  value: string
  note: string
  tone?: KpiTone
}

/** ພາບລວມ — the prototype's `home()`, cut to what the signed-in user is responsible for. */
export function OverviewPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  const name = authStore((s) => s.user?.name ?? s.user?.username ?? '')
  const v = useOverview()
  const { focus, is, has, rows, stats: s, money: m } = v
  const dash = '—'
  const items = (n?: number) => k('itemsCount', { count: n ?? 0 })
  const receipts = k('receiptsCount', { count: m?.received.count ?? 0 })

  const outstanding: Kpi = {
    label: k('kpi.outstanding'),
    value: s ? kip(s.open.amount) : dash,
    note: items(s?.open.count),
  }
  const overdue: Kpi = {
    label: k('kpi.overdue'),
    value: String(s?.overdue.count ?? dash),
    note: s ? kip(s.overdue.amount) : '',
    tone: 'bad',
  }
  const received: Kpi = {
    label: k('kpi.received'),
    value: m ? kip(m.received.amount) : dash,
    note: receipts,
  }
  const kpis: Kpi[] =
    focus === 'finance'
      ? [
          {
            label: k('kpi.waitingVerify'),
            value: m ? kip(m.waiting.amount) : dash,
            note: items(m?.waiting.count),
          },
          received,
          {
            label: k('kpi.outstanding'),
            value: m ? kip(m.outstanding.amount) : dash,
            note: items(m?.outstanding.count),
            tone: 'bad',
          },
        ]
      : focus === 'review' || focus === 'approve'
        ? [
            {
              label: k(`kpi.mine.${focus}`),
              value: String(v.mineCount),
              note: k('kpi.mineNote'),
            },
            {
              label: k('kpi.queue'),
              value: String(v.pendingTotal ?? 0),
              note: k('kpi.queueNote'),
            },
            overdue,
          ]
        : focus === 'executive'
          ? [outstanding, received, overdue]
          : [
              outstanding,
              overdue,
              {
                label: k('kpi.todo'),
                value: String(rows.length),
                note: k('todayItems'),
              },
            ]

  const tiles: { to: string; value: ReactNode; label: string }[] = [
    has('approvals.read') &&
      is('tracking', 'review', 'approve') && {
        to: '/approvals',
        value: v.pendingTotal ?? dash,
        label: k('tilePending'),
      },
    has('payments.read') &&
      is('tracking', 'finance', 'executive') && {
        to: '/finance',
        value: s?.by_status.VERIFYING ?? 0,
        label: k('tileVerify'),
      },
    has('certificates.read') &&
      is('tracking', 'approve', 'executive') && {
        to: '/certificates',
        value: v.certSummary?.ready ?? dash,
        label: k('tileCert'),
      },
    has('certificates.read') &&
      is('approve', 'executive') && {
        to: '/certificates',
        value: v.certSummary?.pending_sign ?? dash,
        label: k('tileSign'),
      },
    has('projects.read') &&
      is('tracking', 'review', 'executive') && {
        to: '/projects',
        value: v.expiringTotal ?? dash,
        label: k('tileExpiring'),
      },
  ].filter((x) => x !== false)

  const viewAll =
    is('review', 'approve') && !is('tracking')
      ? '/approvals'
      : focus === 'finance'
        ? '/finance'
        : '/obligations'

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 font-bold text-2xl leading-snug">
            {k('hello', { name })}
          </h1>
          <p className="m-0 text-muted-foreground">
            {focus === 'executive'
              ? k('todayExecutive', { date: dmy(todayIso()) })
              : k('today', { date: dmy(todayIso()), count: rows.length })}
          </p>
          <Chip tone="accent" className="mt-2">
            {k(`focus.${focus}`)}
          </Chip>
        </div>
        {is('tracking') && has('projects.manage') && (
          <Button asChild>
            <Link to="/projects/register">
              <Plus className="mr-1.5 h-4 w-4" />
              {t('modules.projects.list.title')}
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-3.5 md:grid-cols-[1.4fr_1fr_1fr]">
        {kpis.map((x, i) => (
          <KpiCard key={x.label} highlight={i === 0} {...x} />
        ))}
      </div>

      {tiles.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">
          {tiles.map((x) => (
            <ShortcutTile key={x.label} {...x} />
          ))}
        </div>
      )}

      {has('obligations.read') && <PipelineCard byStage={s?.by_stage} />}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="m-0 font-bold text-base">
            {focus === 'executive' ? k('overdueTitle') : k('todoTitle')}
          </h2>
          <Link to={viewAll} className="font-semibold text-primary">
            {k('viewAll')}
          </Link>
        </div>
        {rows.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            {focus === 'executive' ? k('noOverdue') : k('noTodo')}
          </div>
        ) : (
          rows.map((r) => <TodoRow key={r.key} r={r} />)
        )}
      </div>
    </div>
  )
}
