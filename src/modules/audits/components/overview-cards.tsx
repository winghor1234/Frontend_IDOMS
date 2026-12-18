import { Link } from '@tanstack/react-router'
import { CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Card, Meter } from '@/modules/common/components/panel'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { daysLeft, mixOf } from '../model/audit.rules'
import type { AuditListItem, AuditSummary, AuditTab } from '../model/types'
import { VerdictChip } from './verdict-chip'

export const BAR: Record<AuditTab, string> = {
  OK: 'bg-(--tone-ok)',
  PARTIAL: 'bg-(--tone-warn)',
  NON: 'bg-(--tone-bad)',
  WAIT: 'bg-muted-foreground/40',
}
/** Green ≥ 80 %, amber ≥ 60 %, red below — the design's bar colours. */
export const pctBar = (pct: number) =>
  pct >= 80 ? BAR.OK : pct >= 60 ? BAR.PARTIAL : BAR.NON

/** ສັດສ່ວນຜົນການປະເມີນ + ອັດຕາຜ່ານຕາມໝວດເກນ */
export function MixCard({ s }: { s: AuditSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.overview',
  })
  const { t: v } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const mix = mixOf(s.counts)
  return (
    <Card title={k('mix')} side={k('mixTotal', { n: s.total })}>
      <div
        role="img"
        aria-label={mix
          .map((m) => `${v(`verdict.${m.tab}`)} ${m.n}`)
          .join(', ')}
        className="flex h-3 overflow-hidden rounded-full bg-muted"
      >
        {mix.map((m) => (
          <div
            key={m.tab}
            className={BAR[m.tab]}
            style={{ width: `${m.pct}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {mix.map((m) => (
          <span key={m.tab} className="flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-full', BAR[m.tab])} />
            {v(`verdict.${m.tab}`)} <b>{m.n}</b> · {m.pct}%
          </span>
        ))}
      </div>
      <hr className="my-4" />
      <h3 className="mb-3 font-semibold text-sm">{k('categories')}</h3>
      <div className="space-y-2.5">
        {s.categories.map((c) => (
          <div key={c.category} className="flex items-center gap-3 text-sm">
            <span className="w-44 shrink-0">{v(`category.${c.category}`)}</span>
            <Meter pct={c.pct ?? 0} className={pctBar(c.pct ?? 0)} />
            <span className="w-10 text-right tabular-nums">
              {c.pct === null ? '—' : `${c.pct}%`}
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function AuditLine({ a, end }: { a: AuditListItem; end: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b py-2.5 last:border-b-0">
      <span className="min-w-0 flex-1">
        <Link
          to="/audits/$auditId"
          params={{ auditId: a.id }}
          className="font-medium text-primary"
        >
          {a.business.name}
        </Link>
        <small className="block text-muted-foreground">
          {a.code}
          {a.business.province && ` · ${a.business.province}`} ·{' '}
          {dmy(a.visit_date)}
        </small>
      </span>
      {end}
    </div>
  )
}

/** ໜ່ວຍທຸລະກິດທີ່ບໍ່ປະຕິບັດຕາມ */
export function NonCompliantCard({ rows }: { rows: AuditListItem[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.overview',
  })
  return (
    <Card
      title={k('non')}
      side={
        <Link
          to="/audits/list"
          search={{ tab: 'NON' }}
          className="text-primary"
        >
          {k('seeAll')}
        </Link>
      }
    >
      {rows.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">{k('nonEmpty')}</p>
      ) : (
        rows.map((a) => (
          <AuditLine
            key={a.id}
            a={a}
            end={
              <>
                <VerdictChip tab={a.tab} />
                <b className="w-12 text-right tabular-nums">{a.score}%</b>
                <Button asChild variant="outline" size="sm">
                  <Link to="/messaging/new">{k('notify')}</Link>
                </Button>
              </>
            }
          />
        ))
      )}
    </Card>
  )
}

/** ຂໍ້ພົບເຫັນທີ່ຍັງເປີດ (most urgent first) */
export function FindingsCard({ s }: { s: AuditSummary }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const today = todayIso()
  const late = s.findings.filter((f) => daysLeft(f.due_date, today) < 0).length
  return (
    <Card title={k('overview.findings')} side={k('overview.late', { n: late })}>
      {s.findings.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">
          {k('overview.findingsEmpty')}
        </p>
      ) : (
        s.findings.map((f) => {
          const left = daysLeft(f.due_date, today)
          return (
            <div
              key={f.id}
              className="flex items-start gap-2 border-b py-2.5 last:border-b-0"
            >
              <Chip tone={f.severity === 'HIGH' ? 'bad' : 'warn'}>
                {k(`severity.${f.severity}`)}
              </Chip>
              <span className="min-w-0 flex-1">
                <Link
                  to="/audits/$auditId"
                  params={{ auditId: f.audit_id }}
                  search={{ tab: 'find' }}
                  className="font-medium text-primary"
                >
                  {f.title}
                </Link>
                <small className="block text-muted-foreground">
                  {f.company} · {f.audit_code}
                </small>
              </span>
              <span className="text-right text-sm">
                <span className="block tabular-nums">{dmy(f.due_date)}</span>
                <small
                  className={
                    left < 0 ? 'text-(--tone-bad)' : 'text-muted-foreground'
                  }
                >
                  {left < 0
                    ? k('dueLate', { n: -left })
                    : k('dueLeft', { n: left })}
                </small>
              </span>
            </div>
          )
        })
      )}
    </Card>
  )
}

/** ກຳນົດການກວດທີ່ຈະມາ */
export function UpcomingCard({ rows }: { rows: AuditListItem[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.overview',
  })
  return (
    <Card title={k('upcoming')}>
      {rows.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">
          {k('upcomingEmpty')}
        </p>
      ) : (
        rows.map((a) => (
          <AuditLine
            key={a.id}
            a={a}
            end={
              <Chip tone="info" icon={CalendarClock}>
                {a.lead?.name ?? '—'}
              </Chip>
            }
          />
        ))
      )}
    </Card>
  )
}

/** ວຽກຂອງຜູ້ກວດສອບ: done share per lead. */
export function LoadCard({ s }: { s: AuditSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.overview',
  })
  return (
    <Card title={k('load')}>
      <div className="space-y-3">
        {s.load.map((l) => (
          <div key={l.lead.id} className="space-y-1 text-sm">
            <div className="flex gap-2">
              <span className="min-w-0 flex-1 truncate">{l.lead.name}</span>
              <span className="text-muted-foreground">
                {k('loadNote', { open: l.open, total: l.total })}
              </span>
            </div>
            <Meter
              pct={
                l.total ? Math.round(((l.total - l.open) / l.total) * 100) : 0
              }
              className="bg-primary"
            />
          </div>
        ))}
        {s.load.length === 0 && (
          <p className="m-0 text-muted-foreground">{k('loadEmpty')}</p>
        )}
      </div>
    </Card>
  )
}

/** ເກນຕັດສິນ (read here, edited on the criteria page). */
export function ThresholdsCard({ s }: { s: AuditSummary }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const t = s.thresholds
  const rows: [AuditTab, string][] = [
    ['OK', `≥ ${t.ok_min}%`],
    ['PARTIAL', `${t.partial_min}–${t.ok_min - 1}%`],
    ['NON', `< ${t.partial_min}%`],
  ]
  return (
    <Card title={k('overview.thresholds')}>
      <div className="space-y-2">
        {rows.map(([tab, range]) => (
          <div key={tab} className="flex items-center justify-between text-sm">
            <VerdictChip tab={tab} />
            <span className="tabular-nums">{range}</span>
          </div>
        ))}
      </div>
      <Button asChild variant="outline" size="sm" className="mt-3 w-full">
        <Link to="/audits/criteria">{k('overview.seeCriteria')}</Link>
      </Button>
    </Card>
  )
}
