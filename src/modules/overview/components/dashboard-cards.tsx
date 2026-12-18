import { Link } from '@tanstack/react-router'
import { Building2, CheckCircle2, Plus, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Card, Meter } from '@/modules/common/components/panel'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { millions, monthBars } from '../model/dashboard.rules'
import type {
  AuditFigures,
  DashboardTask,
  PaymentFigures,
  UpcomingDue,
  Verdict,
} from '../model/types'
import { TaskRow } from './task-row'

/** "ວຽກດ່ວນຂອງທ່ານ": the first four tasks, or the all-clear note. */
export function UrgentCard({ tasks }: { tasks: DashboardTask[] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  return (
    <Card
      title={k('urgent')}
      side={
        <Button asChild size="sm" variant="ghost">
          <Link to="/dashboard/tasks">{k('seeAll')}</Link>
        </Button>
      }
    >
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <CheckCircle2 aria-hidden className="size-8 text-(--tone-ok)" />
          <p className="m-0 text-muted-foreground text-sm">{k('noUrgent')}</p>
          <Button asChild size="sm" variant="outline">
            <Link to="/reports">{k('openReports')}</Link>
          </Button>
        </div>
      ) : (
        <div className="-my-3 divide-y">
          {tasks.map((t) => (
            <TaskRow key={t.key} t={t} />
          ))}
        </div>
      )}
    </Card>
  )
}

/** "ການຮັບເງິນພັນທະ 6 ເດືອນ": received vs still owed, stacked, in millions of kip. */
export function CollectionCard({ p }: { p: PaymentFigures }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.overview.money',
  })
  const bars = monthBars(p.months)
  const label = (ym: string) => k('month', { m: Number(ym.slice(5, 7)) })
  return (
    <Card
      title={k('title')}
      side={
        <span className="flex gap-3 text-xs">
          <Legend className="bg-primary" label={k('received')} />
          <Legend className="bg-(--tone-warn)" label={k('pending')} />
        </span>
      }
    >
      <div
        role="img"
        aria-label={k('aria', {
          list: bars
            .map((b) =>
              k('ariaMonth', {
                m: label(b.month),
                r: millions(b.received),
                p: millions(b.pending),
              })
            )
            .join(', '),
        })}
        className="flex h-44 items-end gap-3"
      >
        {bars.map((b) => (
          <div
            key={b.month}
            className="flex h-full flex-1 flex-col items-center justify-end gap-1"
          >
            <small className="tabular-nums">{millions(b.total)}</small>
            <div className="flex h-[80%] w-8 flex-col justify-end overflow-hidden rounded-t">
              <div
                className="bg-(--tone-warn)"
                style={{ height: `${b.pendingPct}%` }}
              />
              <div
                className="bg-primary"
                style={{ height: `${b.receivedPct}%` }}
              />
            </div>
            <small className="text-muted-foreground">{label(b.month)}</small>
          </div>
        ))}
      </div>
      <p className="m-0 mt-2 text-muted-foreground text-xs">{k('unit')}</p>
    </Card>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1 text-muted-foreground">
      <span className={`size-2.5 rounded-sm ${className}`} />
      {label}
    </span>
  )
}

/** "ກຳນົດຊຳລະທີ່ຈະມາ": the next open obligations by due date. */
export function UpcomingCard({ items }: { items: UpcomingDue[] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  return (
    <Card
      title={k('upcoming')}
      side={
        <Button asChild size="sm" variant="ghost">
          <Link to="/periods/calendar">{k('calendar')}</Link>
        </Button>
      }
    >
      {items.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">{k('noUpcoming')}</p>
      ) : (
        <ul className="-my-2 m-0 list-none divide-y p-0">
          {items.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <Link
                  to="/obligations/$obligationId"
                  params={{ obligationId: u.id }}
                  className="block truncate font-medium text-primary text-sm"
                >
                  {u.business}
                </Link>
                <small className="text-muted-foreground tabular-nums">
                  {dmy(u.due_date)} · {kip(u.balance)}
                </small>
              </span>
              <Chip tone={u.days <= 14 ? 'warn' : 'muted'}>
                {k('leftDays', { n: u.days })}
              </Chip>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

const VERDICTS: { v: Verdict; tone: Tone; bar: string }[] = [
  { v: 'OK', tone: 'ok', bar: 'bg-(--tone-ok)' },
  { v: 'PARTIAL', tone: 'warn', bar: 'bg-(--tone-warn)' },
  { v: 'NON', tone: 'bad', bar: 'bg-(--tone-bad)' },
  { v: 'WAIT', tone: 'muted', bar: 'bg-muted-foreground/40' },
]

/** "ການປະຕິບັດຕາມ": registered businesses by this year's audit verdict. */
export function ComplianceCard({ a }: { a: AuditFigures }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  const pct = (n: number) =>
    a.businesses ? Math.round((n / a.businesses) * 100) : 0
  return (
    <Card
      title={k('compliance')}
      side={
        <Button asChild size="sm" variant="ghost">
          <Link to="/audits">{k('details')}</Link>
        </Button>
      }
    >
      <div className="space-y-3">
        {VERDICTS.map(({ v, tone, bar }) => (
          <div key={v} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Chip tone={tone}>{t(`modules.audits.verdict.${v}`)}</Chip>
              <b className="text-sm tabular-nums">
                {k('places', { count: a.compliance[v] })}
              </b>
            </div>
            <Meter pct={pct(a.compliance[v])} className={bar} />
          </div>
        ))}
        <p className="m-0 text-muted-foreground text-xs">
          {k('complianceOf', { count: a.businesses })}
        </p>
      </div>
    </Card>
  )
}

/** Nothing registered yet (design `Dash_Empty`). */
export function EmptyBoard({ canRegister }: { canRegister: boolean }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-primary/10 text-primary">
        <Building2 aria-hidden className="size-6" />
      </span>
      <h2 className="m-0 font-bold text-lg">{k('empty')}</h2>
      <p className="m-0 max-w-md text-muted-foreground text-sm">
        {k('emptyHint')}
      </p>
      {canRegister && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link to="/projects/register">
              <Plus className="mr-2 size-4" />
              {k('register')}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/imports">
              <Upload className="mr-2 size-4" />
              {k('importExcel')}
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}
