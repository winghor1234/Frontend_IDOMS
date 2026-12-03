import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { cn } from '@/core/utils/cn'
import { useApprovalsQuery } from '@/modules/approvals/api/queries'
import { decideBlockFor } from '@/modules/approvals/components/decision-box'
import {
  useCertificateSummaryQuery,
  useCertificatesQuery,
  useCertificatesReadyQuery,
} from '@/modules/certificates/api/queries'
import { CertificateStatusChip } from '@/modules/certificates/components/certificate-doc'
import { Chip } from '@/modules/common/components/status-chip'
import {
  dmy,
  EXPIRY_WARN_DAYS,
  kip,
  todayIso,
} from '@/modules/common/model/constants'
import {
  useObligationStatsQuery,
  useObligationsQuery,
} from '@/modules/obligations/api/queries'
import {
  ObligationStatusChip,
  STAGE_COLOR,
} from '@/modules/obligations/components/obligation-status-chip'
import type { ObligationListItem } from '@/modules/obligations/model/types'
import {
  useFinanceSummaryQuery,
  usePaymentsQuery,
} from '@/modules/payments/api/queries'
import { useProjectsQuery } from '@/modules/projects/api/queries'
import { Button } from '@/shared/components/ui/button'

const card = 'rounded-2xl border bg-card shadow-(--e2)'

/**
 * What the dashboard is about, from the user's permissions (not role names, so a custom role
 * works too): one responsibility → that role's dashboard; several (owner / admin) → `all`;
 * none of the action permissions → `executive` (read-only overview).
 */
type Focus = 'tracking' | 'review' | 'approve' | 'finance' | 'executive' | 'all'

function focusOf(has: (c: string) => boolean): Focus {
  const duties: Focus[] = []
  if (has('obligations.manage') || has('projects.manage'))
    duties.push('tracking')
  if (has('obligations.review') || has('projects.review')) duties.push('review')
  if (has('obligations.approve') || has('projects.approve'))
    duties.push('approve')
  if (has('payments.verify')) duties.push('finance')
  if (duties.length === 0) return 'executive'
  return duties.length === 1 ? (duties[0] as Focus) : 'all'
}

/** One "to do" line: an obligation, an approval request or a payment. */
interface Row {
  key: string
  title: string
  sub: string
  chip: ReactNode
  date: string
  stage: number
  link:
    | { obligationId: string }
    | { projectId: string }
    | { certificateId: string }
}

const obligationRow = (o: ObligationListItem): Row => ({
  key: `o${o.id}`,
  title: o.company.name,
  sub: `${o.code} · ${o.type.name}`,
  chip: <ObligationStatusChip status={o.status} />,
  date: dmy(o.due_date),
  stage: o.stage ?? 0,
  link: { obligationId: o.id },
})

/** ພາບລວມ — the prototype's `home()`, cut to what the signed-in user is responsible for. */
export function OverviewPage() {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.overview.${s}`, o)
  const name = authStore((s) => s.user?.name ?? s.user?.username ?? '')
  const userId = authStore((s) => s.user?.id)
  const permissions = authStore((s) => s.permissions)
  const has = (c: string) => permissions.includes(c)
  const focus = focusOf(has)
  const is = (...f: Focus[]) => f.includes(focus) || focus === 'all'

  const stats = useObligationStatsQuery(has('obligations.read'))
  const money = useFinanceSummaryQuery(has('payments.read'))
  const approvals = useApprovalsQuery(
    { status: 'PENDING', limit: 100 },
    has('approvals.read')
  )
  const drafts = useObligationsQuery(
    { stage: 0, limit: 10 },
    is('tracking') && has('obligations.read')
  )
  const overdue = useObligationsQuery(
    { overdue: true, limit: 10 },
    is('tracking', 'executive') && has('obligations.read')
  )
  const verifyQueue = usePaymentsQuery(
    { status: 'PENDING_VERIFY', limit: 10 },
    is('finance') && has('payments.read')
  )
  const expiring = useProjectsQuery(
    { expiring_within_days: EXPIRY_WARN_DAYS, limit: 1 },
    has('projects.read')
  )
  const certSummary = useCertificateSummaryQuery(has('certificates.read'))
  const toSign = useCertificatesQuery(
    { status: 'PENDING_SIGN', limit: 20 },
    is('approve') && has('certificates.sign')
  )
  const certReady = useCertificatesReadyQuery(
    is('tracking') && has('certificates.issue')
  )

  // Approval requests whose OPEN step this user may decide (reviewer or approver step).
  const mine = (approvals.data?.items ?? []).filter(
    (r) => decideBlockFor(r, userId, permissions) === null
  )

  const rows: Row[] = []
  if (is('review', 'approve'))
    for (const r of mine)
      rows.push({
        key: `a${r.id}`,
        title: r.title ?? r.entity_id,
        sub: r.ref ?? '',
        chip: <Chip tone="info">{t(`modules.approvals.type.${r.type}`)}</Chip>,
        date: dmy(r.submitted_at.slice(0, 10)),
        stage: 1,
        link:
          r.entity_type === 'project'
            ? { projectId: r.entity_id }
            : { obligationId: r.entity_id },
      })
  if (is('finance'))
    for (const p of verifyQueue.data?.items ?? [])
      rows.push({
        key: `p${p.id}`,
        title: p.company.name,
        sub: `${p.code} · ${p.obligations[0]?.code ?? ''} · ${kip(p.amount)}`,
        chip: (
          <Chip tone="info">
            {t('modules.finance.paymentStatus.PENDING_VERIFY')}
          </Chip>
        ),
        date: dmy(p.paid_date),
        stage: 4,
        link: { obligationId: p.obligations[0]?.id ?? '' },
      })
  if (is('tracking')) {
    const seen = new Set<string>()
    for (const o of [
      ...(drafts.data?.items ?? []),
      ...(overdue.data?.items ?? []),
    ])
      if (!seen.has(o.id)) {
        seen.add(o.id)
        rows.push(obligationRow(o))
      }
  }
  // Certificates: the head signs prepared ones; tracking prepares for closed obligations.
  if (is('approve') && has('certificates.sign'))
    for (const c of toSign.data?.items ?? [])
      rows.push({
        key: `c${c.id}`,
        title: c.company.name,
        sub: `${c.code} · ${c.obligation?.code ?? c.project.code} · ${kip(c.amount)}`,
        chip: <CertificateStatusChip status={c.status} />,
        date: dmy(c.created_at.slice(0, 10)),
        stage: 5,
        link: { certificateId: c.id },
      })
  if (is('tracking') && has('certificates.issue'))
    for (const o of certReady.data?.items ?? [])
      rows.push({
        key: `r${o.id}`,
        title: o.company.name,
        sub: `${o.code} · ${o.type} · ${kip(o.amount)}`,
        chip: <Chip tone="ok">{t('modules.certificates.readyChip')}</Chip>,
        date: o.closed_at ? dmy(o.closed_at.slice(0, 10)) : '',
        stage: 5,
        link: { obligationId: o.id },
      })
  if (focus === 'executive')
    for (const o of overdue.data?.items ?? []) rows.push(obligationRow(o))

  const s = stats.data
  const m = money.data
  const items = (n?: number) => k('itemsCount', { count: n ?? 0 })
  const dash = '—'

  // Three KPIs per focus (prototype `.kpis`: the first is the highlighted one).
  const kpis: { label: string; value: string; note: string; bad?: boolean }[] =
    focus === 'finance'
      ? [
          {
            label: k('kpi.waitingVerify'),
            value: m ? kip(m.waiting.amount) : dash,
            note: items(m?.waiting.count),
          },
          {
            label: k('kpi.received'),
            value: m ? kip(m.received.amount) : dash,
            note: k('receiptsCount', { count: m?.received.count ?? 0 }),
          },
          {
            label: k('kpi.outstanding'),
            value: m ? kip(m.outstanding.amount) : dash,
            note: items(m?.outstanding.count),
            bad: true,
          },
        ]
      : focus === 'review' || focus === 'approve'
        ? [
            {
              label: k(`kpi.mine.${focus}`),
              value: String(mine.length),
              note: k('kpi.mineNote'),
            },
            {
              label: k('kpi.queue'),
              value: String(approvals.data?.total ?? 0),
              note: k('kpi.queueNote'),
            },
            {
              label: k('kpi.overdue'),
              value: String(s?.overdue.count ?? dash),
              note: s ? kip(s.overdue.amount) : '',
              bad: true,
            },
          ]
        : focus === 'executive'
          ? [
              {
                label: k('kpi.outstanding'),
                value: s ? kip(s.open.amount) : dash,
                note: items(s?.open.count),
              },
              {
                label: k('kpi.received'),
                value: m ? kip(m.received.amount) : dash,
                note: k('receiptsCount', { count: m?.received.count ?? 0 }),
              },
              {
                label: k('kpi.overdue'),
                value: String(s?.overdue.count ?? dash),
                note: s ? kip(s.overdue.amount) : '',
                bad: true,
              },
            ]
          : [
              {
                label: k('kpi.outstanding'),
                value: s ? kip(s.open.amount) : dash,
                note: items(s?.open.count),
              },
              {
                label: k('kpi.overdue'),
                value: String(s?.overdue.count ?? dash),
                note: s ? kip(s.overdue.amount) : '',
                bad: true,
              },
              {
                label: k('kpi.todo'),
                value: String(rows.length),
                note: k('todayItems'),
              },
            ]

  const tiles: { to: string; value: ReactNode; label: string }[] = []
  if (has('approvals.read') && is('tracking', 'review', 'approve'))
    tiles.push({
      to: '/approvals',
      value: approvals.data?.total ?? dash,
      label: k('tilePending'),
    })
  if (has('payments.read') && is('tracking', 'finance', 'executive'))
    tiles.push({
      to: '/finance',
      value: s?.by_status.VERIFYING ?? 0,
      label: k('tileVerify'),
    })
  if (has('certificates.read') && is('tracking', 'approve', 'executive'))
    tiles.push({
      to: '/certificates',
      value: certSummary.data?.ready ?? dash,
      label: k('tileCert'),
    })
  if (has('certificates.read') && is('approve', 'executive'))
    tiles.push({
      to: '/certificates',
      value: certSummary.data?.pending_sign ?? dash,
      label: k('tileSign'),
    })
  if (has('projects.read') && is('tracking', 'review', 'executive'))
    tiles.push({
      to: '/projects',
      value: expiring.data?.total ?? dash,
      label: k('tileExpiring'),
    })

  const stageTotal = (s?.by_stage ?? []).reduce((a, b) => a + b, 0)
  const stages = [1, 2, 3, 4, 5, 6].map((n) => k(`stage${n}`))

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-6">
      {/* .hello */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 font-bold text-2xl leading-snug">
            {k('hello', { name })}
          </h1>
          <p className="m-0 text-muted-foreground">
            {focus === 'executive'
              ? k('todayExecutive', {
                  date: dmy(todayIso()),
                })
              : k('today', {
                  date: dmy(todayIso()),
                  count: rows.length,
                })}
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

      {/* .kpis */}
      <div className="grid gap-3.5 md:grid-cols-[1.4fr_1fr_1fr]">
        {kpis.map((x, i) => (
          <Kpi
            key={x.label}
            className={
              i === 0 ? 'bg-linear-to-b from-(--brand-soft) to-card' : undefined
            }
            label={x.label}
            value={x.value}
            note={x.note}
            valueClass={x.bad ? 'text-red-700 dark:text-red-400' : undefined}
          />
        ))}
      </div>

      {/* shortcut .tiles */}
      {tiles.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">
          {tiles.map((x) => (
            <Tile key={x.label} to={x.to} value={x.value} label={x.label} />
          ))}
        </div>
      )}

      {/* pipeline card */}
      {has('obligations.read') && (
        <section className={cn(card, 'p-5')}>
          <h2 className="mb-3 font-bold text-base">{k('pipeline')}</h2>
          <div className="mt-1.5 mb-4.5 flex h-2.5 overflow-hidden rounded-full bg-muted">
            {stageTotal > 0 &&
              (s?.by_stage ?? []).map((n, i) =>
                n ? (
                  <i
                    key={stages[i]}
                    style={{ flex: n, background: STAGE_COLOR[i] }}
                  />
                ) : null
              )}
          </div>
          <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-6">
            {stages.map((label, i) => (
              <Link
                key={label}
                to="/obligations"
                className="rounded-xl border bg-background p-3 text-left transition hover:-translate-y-0.5 hover:shadow-(--e2)"
              >
                <em
                  className="mb-2 block size-2 rounded-full"
                  style={{ background: STAGE_COLOR[i] }}
                />
                <b className="block font-bold text-2xl text-primary leading-tight">
                  {s?.by_stage[i] ?? dash}
                </b>
                <span className="text-muted-foreground text-sm">{label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* to do (or, for the executive, what is overdue) */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="m-0 font-bold text-base">
            {focus === 'executive' ? k('overdueTitle') : k('todoTitle')}
          </h2>
          <Link
            to={
              is('review', 'approve') && !is('tracking')
                ? '/approvals'
                : focus === 'finance'
                  ? '/finance'
                  : '/obligations'
            }
            className="font-semibold text-primary"
          >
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
  value: ReactNode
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

/** The prototype's `.trow`: stage avatar, who, chip, date. */
function TodoRow({ r }: { r: Row }) {
  const color = STAGE_COLOR[r.stage] ?? STAGE_COLOR[1]
  const cls =
    'mb-2.5 grid grid-cols-[36px_1fr] items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 shadow-(--e2) transition hover:border-primary md:grid-cols-[36px_1fr_auto_110px]'
  const body = (
    <>
      <span
        className="grid size-9 place-items-center rounded-full font-bold"
        style={{ background: `color-mix(in srgb, ${color} 14%, #fff)`, color }}
      >
        {r.stage + 1}
      </span>
      <div>
        {r.title}
        <small className="block text-muted-foreground text-sm">{r.sub}</small>
      </div>
      <div className="justify-self-start">{r.chip}</div>
      <div className="text-sm">{r.date}</div>
    </>
  )
  return 'projectId' in r.link ? (
    <Link
      to="/projects/$projectId"
      params={{ projectId: r.link.projectId }}
      className={cls}
    >
      {body}
    </Link>
  ) : 'certificateId' in r.link ? (
    <Link
      to="/certificates/$certificateId"
      params={{ certificateId: r.link.certificateId }}
      className={cls}
    >
      {body}
    </Link>
  ) : (
    <Link
      to="/obligations/$obligationId"
      params={{ obligationId: r.link.obligationId }}
      className={cls}
    >
      {body}
    </Link>
  )
}
