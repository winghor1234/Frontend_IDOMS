import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { useApprovalsQuery, useProjectsQuery } from '../api/queries'
import { Chip } from '../components/status-chip'
import { dmy, EXPIRY_WARN_DAYS } from '../model/constants'
import type { ApprovalRequest } from '../model/types'

/** Stage colours of the prototype (`COL`): draft · review · notify · collect · verify · close. */
const STAGE_COLORS = [
  '#98a2b3',
  '#175cd3',
  '#0b6e5f',
  '#e08a2e',
  '#7a5af8',
  '#067647',
]

const card = 'rounded-2xl border bg-card shadow-(--e2)'

/**
 * ພາບລວມ — the prototype's `home()`: greeting, three KPIs, shortcut tiles, the six obligation
 * stages and "to do today". Figures that depend on the obligations module (not built yet) show
 * "—" instead of invented numbers; approvals and license expiry are live.
 */
export function OverviewPage() {
  const { t } = useTranslation()
  const name = authStore((s) => s.user?.name ?? s.user?.username ?? '')
  const canRegister = useCan('projects.manage')
  const canApprovals = useCan('approvals.read')
  const pending = useApprovalsQuery({ status: 'PENDING', limit: 20 })
  const expiring = useProjectsQuery({
    expiring_within_days: EXPIRY_WARN_DAYS,
    limit: 1,
  })
  const todo = canApprovals ? (pending.data?.items ?? []) : []
  const todoCount = canApprovals ? (pending.data?.total ?? 0) : 0
  const today = dmy(new Date().toISOString().slice(0, 10))
  const stages = [1, 2, 3, 4, 5, 6].map((n) =>
    t(`modules.projects.overview.stage${n}`)
  )

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-6">
      {/* .hello */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 font-bold text-2xl leading-snug">
            {t('modules.projects.overview.hello', { name })}
          </h1>
          <p className="m-0 text-muted-foreground">
            {t('modules.projects.overview.today', {
              date: today,
              count: todoCount,
            })}
          </p>
        </div>
        {canRegister && (
          <Button asChild>
            <Link to="/projects/register">
              <Plus className="mr-1.5 h-4 w-4" />
              {t('modules.projects.list.title')}
            </Link>
          </Button>
        )}
      </div>

      {/* .kpis */}
      <div className="grid gap-3.5 md:grid-cols-[1.4fr_1fr_1fr]">
        <Kpi
          className="bg-linear-to-b from-(--brand-soft) to-card"
          label={t('modules.projects.overview.outstanding')}
          value="—"
          note={t('modules.projects.overview.notYet')}
        />
        <Kpi
          label={t('modules.projects.overview.overdue')}
          value="—"
          valueClass="text-red-700 dark:text-red-400"
          note={t('modules.projects.overview.notYet')}
        />
        <Kpi
          label={t('modules.projects.overview.todo')}
          value={String(todoCount)}
          note={t('modules.projects.overview.todayItems')}
        />
      </div>

      {/* shortcut .tiles */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">
        <Tile
          to="/approvals"
          value={canApprovals ? (pending.data?.total ?? '—') : '—'}
          label={t('modules.projects.overview.tilePending')}
        />
        <Tile
          to="/finance"
          value="—"
          label={t('modules.projects.overview.tileVerify')}
        />
        <Tile
          to="/certificates"
          value="—"
          label={t('modules.projects.overview.tileCert')}
        />
        <Tile
          to="/projects"
          value={expiring.data?.total ?? '—'}
          label={t('modules.projects.overview.tileExpiring')}
        />
      </div>

      {/* pipeline card */}
      <section className={cn(card, 'p-5')}>
        <h2 className="mb-3 font-bold text-base">
          {t('modules.projects.overview.pipeline')}
        </h2>
        <div
          className="mt-1.5 mb-4.5 h-2.5 rounded-full bg-muted"
          title={t('modules.projects.overview.notYet')}
        />
        <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-6">
          {stages.map((label, i) => (
            <Link
              key={label}
              to="/obligations"
              className="rounded-xl border bg-background p-3 text-left transition hover:-translate-y-0.5 hover:shadow-(--e2)"
            >
              <em
                className="mb-2 block size-2 rounded-full"
                style={{ background: STAGE_COLORS[i] }}
              />
              <b className="block font-bold text-2xl text-primary leading-tight">
                —
              </b>
              <span className="text-muted-foreground text-sm">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* to do today */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="m-0 font-bold text-base">
            {t('modules.projects.overview.todoTitle')}
          </h2>
          {canApprovals && (
            <Link to="/approvals" className="font-semibold text-primary">
              {t('modules.projects.overview.viewAll')}
            </Link>
          )}
        </div>
        {todo.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            {t('modules.projects.overview.noTodo')}
          </div>
        ) : (
          todo.map((r) => <TodoRow key={r.id} r={r} />)
        )}
      </div>
    </div>
  )
}

function Kpi({
  label,
  value,
  note,
  className,
  valueClass,
}: {
  label: string
  value: string
  note: string
  className?: string
  valueClass?: string
}) {
  return (
    <div className={cn(card, 'flex flex-col px-5 py-4.5', className)}>
      <small className="font-medium text-muted-foreground">{label}</small>
      <strong
        className={cn(
          'font-bold text-[26px] text-primary leading-normal tabular-nums',
          valueClass
        )}
      >
        {value}
      </strong>
      <span className="text-muted-foreground text-sm">{note}</span>
    </div>
  )
}

function Tile({
  to,
  value,
  label,
}: {
  to: string
  value: React.ReactNode
  label: string
}) {
  return (
    <Link
      to={to}
      className="rounded-xl border bg-background p-3 text-left transition hover:-translate-y-0.5 hover:shadow-(--e2)"
    >
      <b className="block font-bold text-2xl text-primary leading-snug tabular-nums">
        {value}
      </b>
      <span className="text-muted-foreground text-sm">{label}</span>
    </Link>
  )
}

/** The prototype's `.trow`: stage avatar, who, chip, date. Links to the project. */
function TodoRow({ r }: { r: ApprovalRequest }) {
  const { t } = useTranslation()
  const color = STAGE_COLORS[1]
  const body = (
    <>
      <span
        className="grid size-9 place-items-center rounded-full font-bold"
        style={{ background: `color-mix(in srgb, ${color} 14%, #fff)`, color }}
      >
        {r.current_step}
      </span>
      <div>
        {r.title ?? r.entity_id}
        <small className="block text-muted-foreground text-sm">{r.ref}</small>
      </div>
      <Chip tone="info" className="justify-self-start">
        {t(`modules.projects.approval.type.${r.type}`)}
      </Chip>
      <div className="text-sm">{dmy(r.submitted_at.slice(0, 10))}</div>
    </>
  )
  const cls =
    'mb-2.5 grid grid-cols-[36px_1fr] items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 shadow-(--e2) transition hover:border-primary md:grid-cols-[36px_1fr_auto_110px]'
  return r.entity_type === 'project' ? (
    <Link
      to="/projects/$projectId"
      params={{ projectId: r.entity_id }}
      className={cls}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
