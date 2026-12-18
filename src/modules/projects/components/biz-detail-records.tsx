import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAudits } from '@/modules/audits/api/queries'
import { VerdictChip } from '@/modules/audits/components/verdict-chip'
import { dmy } from '@/modules/common/model/constants'
import { useComplaints } from '@/modules/complaints/api/queries'
import { StatusChip } from '@/modules/complaints/components/complaint-chips'
import { LoadingState } from '@/shared/components/states/loading-state'

/** Enough for one business; older rows stay on the module's own list. */
const LIMIT = 50

/** ການກວດສອບ tab: every audit of this business, newest first. */
export function AuditRecords({ projectId }: { projectId: string }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const list = useAudits({ project_id: projectId, limit: LIMIT, offset: 0 })
  const rows = list.data?.items ?? []
  if (list.isLoading) return <LoadingState />
  if (!rows.length) return <Empty text={k('noAudits')} />
  return (
    <Rows>
      {rows.map((a) => (
        <Row
          key={a.id}
          to="/audits/$auditId"
          params={{ auditId: a.id }}
          title={`${a.code} · ${a.year}`}
          sub={k('auditLine', {
            type: t(`modules.audits.type.${a.type}`),
            lead: a.lead?.name ?? '—',
            date: dmy(a.visit_date),
          })}
          end={
            <>
              {a.score !== null && (
                <span className="font-semibold tabular-nums">{a.score}%</span>
              )}
              <VerdictChip tab={a.tab} />
            </>
          }
        />
      ))}
    </Rows>
  )
}

/** ຄຳຮ້ອງທຸກ tab: complaints linked to this business. */
export function ComplaintRecords({ projectId }: { projectId: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const list = useComplaints({ project_id: projectId, limit: LIMIT, offset: 0 })
  const rows = list.data?.items ?? []
  if (list.isLoading) return <LoadingState />
  if (!rows.length) return <Empty text={k('noComplaints')} />
  return (
    <Rows>
      {rows.map((c) => (
        <Row
          key={c.id}
          to="/complaints/$complaintId"
          params={{ complaintId: c.id }}
          title={`${c.code} · ${c.title}`}
          sub={k('complaintLine', {
            date: dmy(c.received_date),
            officer: c.officer?.name ?? k('unassigned'),
          })}
          end={<StatusChip status={c.status} />}
        />
      ))}
    </Rows>
  )
}

function Rows({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y rounded-lg border bg-card">{children}</ul>
}

function Row({
  to,
  params,
  title,
  sub,
  end,
}: {
  to: string
  params: Record<string, string>
  title: string
  sub: string
  end: React.ReactNode
}) {
  return (
    <li>
      <Link
        to={to}
        params={params}
        className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{title}</span>
          <span className="block text-muted-foreground text-xs">{sub}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">{end}</span>
      </Link>
    </li>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-lg border bg-card p-6 text-center text-muted-foreground text-sm">
      {text}
    </p>
  )
}
