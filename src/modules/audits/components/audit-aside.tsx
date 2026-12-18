import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Card } from '@/modules/common/components/panel'
import { StatusChip } from '@/modules/complaints/components/complaint-chips'
import type { AuditDetail } from '../model/types'

/** ທີມກວດສອບ + ໜ່ວຍທຸລະກິດ + ຄຳຮ້ອງທຸກທີ່ກ່ຽວຂ້ອງ */
export function AuditAside({ a }: { a: AuditDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.detail',
  })
  const team = [
    ...(a.lead ? [{ ...a.lead, role: k('leadRole') }] : []),
    ...a.members.map((m) => ({ ...m, role: k('memberRole') })),
  ]
  return (
    <aside className="space-y-4">
      <Card title={k('team')}>
        <div className="space-y-3">
          {team.map((m) => (
            <div key={m.id} className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-primary">
                {m.name.slice(0, 1)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-sm">
                  {m.name}
                </span>
                <small className="text-muted-foreground">{m.role}</small>
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card title={k('business')}>
        <Link
          to="/projects/$projectId"
          params={{ projectId: a.business.project_id }}
          className="font-medium text-primary"
        >
          {a.business.name}
        </Link>
        <dl className="m-0 mt-2 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{k('company')}</dt>
          <dd className="m-0">{a.business.company}</dd>
          <dt className="text-muted-foreground">TIN</dt>
          <dd className="m-0 font-mono">{a.business.tin}</dd>
          <dt className="text-muted-foreground">{k('sector')}</dt>
          <dd className="m-0">
            {t(`modules.projects.sector.${a.business.sector}`)}
          </dd>
          <dt className="text-muted-foreground">{k('place')}</dt>
          <dd className="m-0">
            {[a.business.district, a.business.province]
              .filter(Boolean)
              .join(', ') || '—'}
          </dd>
        </dl>
      </Card>
      <Card title={k('complaints')}>
        {a.complaints.length === 0 ? (
          <p className="m-0 text-muted-foreground text-sm">
            {k('noComplaints')}
          </p>
        ) : (
          <ul className="m-0 list-none space-y-2.5 p-0">
            {a.complaints.map((c) => (
              <li key={c.id} className="space-y-1 text-sm">
                <Link
                  to="/complaints/$complaintId"
                  params={{ complaintId: c.id }}
                  className="block font-medium text-primary"
                >
                  {c.code} · {c.title}
                </Link>
                <StatusChip status={c.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </aside>
  )
}
