import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Card, Meter } from '@/modules/common/components/panel'
import { Button } from '@/shared/components/ui/button'
import { barPct } from '../model/complaint.rules'
import { COMPLAINT_STATUSES, type ComplaintSummary } from '../model/types'
import { DueText, PriorityBadge, StatusChip } from './complaint-chips'

const FULL_LOAD = 4

/** "ຄຳຮ້ອງຕາມຂັ້ນຕອນ": one tile per status; each opens the list filtered to it. */
export function PipelineCard({ s }: { s: ComplaintSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.overview',
  })
  return (
    <Card title={k('pipeline')} side={k('pipelineHint')}>
      <div className="flex flex-wrap gap-2">
        {COMPLAINT_STATUSES.map((st) => (
          <Link
            key={st}
            to="/complaints/list"
            search={{ status: st }}
            className="flex min-w-32 flex-1 flex-col gap-1.5 rounded-lg border p-3 hover:bg-muted/50"
          >
            <StatusChip status={st} />
            <b className="text-xl tabular-nums">{s.counts[st]}</b>
          </Link>
        ))}
      </div>
    </Card>
  )
}

/** "ຕ້ອງດຳເນີນການກ່ອນ": late first, then by priority. */
export function UrgentCard({ s }: { s: ComplaintSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  return (
    <Card
      title={k('overview.urgent')}
      side={
        <Button asChild size="sm" variant="ghost">
          <Link to="/complaints/list" search={{ tab: 'open' }}>
            {k('overview.seeAll')}
          </Link>
        </Button>
      }
    >
      {s.urgent.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">
          {k('overview.urgentNone')}
        </p>
      ) : (
        <ul className="-my-2 m-0 list-none divide-y p-0">
          {s.urgent.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <PriorityBadge priority={c.priority} />
              <span className="min-w-48 flex-1">
                <Link
                  to="/complaints/$complaintId"
                  params={{ complaintId: c.id }}
                  className="font-medium text-primary"
                >
                  {c.title}
                </Link>
                <small className="block text-muted-foreground">
                  {c.code} · {c.business?.name ?? k('unknownBusiness')} ·{' '}
                  {c.officer?.name ?? k('unassigned')}
                </small>
              </span>
              <StatusChip status={c.status} />
              <DueText c={c} className="text-sm" />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/** "ຕາມປະເພດ": a bar per category. */
export function CategoryCard({ s }: { s: ComplaintSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const max = Math.max(0, ...s.categories.map((c) => c.count))
  return (
    <Card title={k('overview.byCategory')}>
      <div className="space-y-2.5">
        {s.categories.map((c) => (
          <Link
            key={c.category}
            to="/complaints/list"
            search={{ category: c.category }}
            className="flex items-center gap-3 text-sm"
          >
            <span className="w-36 shrink-0">{k(`category.${c.category}`)}</span>
            <Meter pct={barPct(c.count, max)} className="bg-primary" />
            <b className="w-8 text-right tabular-nums">{c.count}</b>
          </Link>
        ))}
      </div>
    </Card>
  )
}

/** "ວຽກຂອງເຈົ້າໜ້າທີ່": open complaints per officer (amber from 3). */
export function OfficersCard({ s }: { s: ComplaintSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.overview',
  })
  return (
    <Card title={k('officers')}>
      {s.officers.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">{k('noOfficers')}</p>
      ) : (
        <div className="space-y-3">
          {s.officers.map((o) => (
            <div key={o.officer.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <b className="truncate">{o.officer.name}</b>
                <small className="shrink-0 text-muted-foreground tabular-nums">
                  {k('openN', { n: o.open })}
                </small>
              </div>
              <Meter
                pct={barPct(Math.min(o.open, FULL_LOAD), FULL_LOAD)}
                className={o.open >= 3 ? 'bg-(--tone-warn)' : 'bg-primary'}
              />
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

/** "ທຸລະກິດທີ່ຖືກຮ້ອງຫຼາຍ" in the last 12 months. */
export function BusinessesCard({ s }: { s: ComplaintSummary }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  return (
    <Card title={k('overview.businesses')}>
      {s.businesses.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">
          {k('overview.noBusinesses')}
        </p>
      ) : (
        <ul className="-my-2 m-0 list-none divide-y p-0">
          {s.businesses.map((b) => (
            <li
              key={b.business.project_id}
              className="flex items-center gap-3 py-2.5 text-sm"
            >
              <span className="min-w-0 flex-1">
                <Link
                  to="/projects/$projectId"
                  params={{ projectId: b.business.project_id }}
                  className="font-medium text-primary"
                >
                  {b.business.name}
                </Link>
                <small className="block text-muted-foreground">
                  {b.categories.map((c) => k(`category.${c}`)).join(', ')}
                </small>
              </span>
              <b className="shrink-0 tabular-nums">
                {k('overview.businessCount', { n: b.count })}
              </b>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
