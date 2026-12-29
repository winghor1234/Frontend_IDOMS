import { useTranslation } from 'react-i18next'

import type { KpiTone } from '@/modules/common/components/kpi-card'
import { dmy, kip } from '@/modules/common/model/constants'
import type { Persona } from '@/modules/common/model/persona'
import type { DashboardSummary } from '../model/types'

export interface Kpi {
  id: string
  label: string
  value: string
  note: string
  tone: KpiTone
  to: string
  search?: Record<string, string>
}

type KpiId =
  | 'owed'
  | 'late'
  | 'approvals'
  | 'failed'
  | 'dueSoon'
  | 'returned'
  | 'returnedBiz'
  | 'mine'
  | 'mineLate'
  | 'extensions'
  | 'waiting'
  | 'received'
  | 'findings'
  | 'audits'
  | 'non'
  | 'linked'
  | 'cmpNew'
  | 'cmpWork'
  | 'cmpLate'
  | 'cmpDone'
  | 'compliance'
  | 'cmpOpen'

/** The tiles of each dashboard, in the design's order (officer: + returned registrations). */
const BY_PERSONA: Record<Persona, KpiId[]> = {
  admin: ['owed', 'late', 'approvals', 'failed'],
  officer: ['owed', 'late', 'dueSoon', 'returned', 'returnedBiz'],
  approver: ['mine', 'mineLate', 'extensions', 'owed'],
  finance: ['waiting', 'received', 'owed', 'late'],
  auditor: ['findings', 'audits', 'non', 'linked'],
  complaint: ['cmpNew', 'cmpWork', 'cmpLate', 'cmpDone'],
  exec: ['owed', 'late', 'compliance', 'cmpOpen'],
}

type Tile = Omit<Kpi, 'id' | 'label'>

/** The persona's KPI tiles; a tile whose section the user cannot read is left out. */
export function useKpis(
  persona: Persona,
  s: DashboardSummary | undefined
): Kpi[] {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.overview.kpi',
  })
  if (!s) return []
  const {
    obligations: o,
    approvals: a,
    payments: p,
    audits: au,
    complaints: c,
  } = s
  const names = (list: string[]) => list.join(' · ') || '—'

  const tiles: Record<KpiId, () => Tile | null> = {
    owed: () =>
      o && {
        value: kip(o.owed.amount),
        note: k('owedNote', { amount: kip(o.unsent) }),
        tone: 'accent',
        to: '/obligations',
      },
    late: () =>
      o && {
        value: k('items', { count: o.overdue.count }),
        note: o.overdue.count
          ? k('lateNote', {
              amount: kip(o.overdue.amount),
              days: o.overdue.max_days,
            })
          : k('none'),
        tone: 'bad',
        to: '/obligations/track',
      },
    approvals: () =>
      a && {
        value: k('requests', { count: a.pending }),
        note: k('lateN', { count: a.late }),
        tone: 'warn',
        to: '/approvals',
      },
    failed: () =>
      s.messages && {
        value: k('items', { count: s.messages.failed }),
        note: k('failedNote'),
        tone: 'bad',
        to: '/messaging/history/failed',
      },
    dueSoon: () =>
      o && {
        value: k('items', { count: o.due_soon.count }),
        note: o.due_soon.first_due
          ? k('dueSoonNote', {
              amount: kip(o.due_soon.amount),
              date: dmy(o.due_soon.first_due),
            })
          : k('none'),
        tone: 'warn',
        to: '/periods/calendar',
      },
    returned: () =>
      o && {
        value: k('items', { count: o.returned.count }),
        note: o.returned.first_code ?? k('none'),
        tone: 'bad',
        to: '/obligations',
        search: { stage: '0' },
      },
    returnedBiz: () =>
      s.returned_projects && {
        value: k('items', { count: s.returned_projects.count }),
        note: s.returned_projects.first_code ?? k('none'),
        tone: 'bad',
        to: '/projects',
        search: { tab: 'draft' },
      },
    mine: () =>
      a && {
        value: k('requests', { count: a.mine }),
        note: k('types', { count: a.mine_types }),
        tone: 'info',
        to: '/approvals',
      },
    mineLate: () =>
      a && {
        value: k('requests', { count: a.mine_late }),
        note: k('mineLateNote'),
        tone: 'bad',
        to: '/approvals',
      },
    extensions: () =>
      a && {
        value: k('waitingN', { count: a.extensions.count }),
        note: a.extensions.first_code ?? k('none'),
        tone: 'warn',
        to: '/extensions',
      },
    waiting: () =>
      p && {
        value: kip(p.waiting.amount),
        note: k('items', { count: p.waiting.count }),
        tone: 'warn',
        to: '/finance/payments',
      },
    received: () =>
      p && {
        value: kip(p.received_month.amount),
        note: k('receivedNote', { count: p.received_month.count }),
        tone: 'accent',
        to: '/finance/receipts',
      },
    findings: () =>
      au && {
        value: String(au.open_findings),
        note: k('findingsNote', { count: au.late_findings }),
        tone: 'info',
        to: '/audits',
      },
    audits: () =>
      au && {
        value: k('auditsN', { count: au.waiting.count }),
        note: names(au.waiting.names),
        tone: 'warn',
        to: '/audits/list',
      },
    non: () =>
      au && {
        value: k('places', { count: au.compliance.NON }),
        note: names(au.non_names),
        tone: 'bad',
        to: '/audits',
      },
    linked: () =>
      c && {
        value: String(c.linked.count),
        note: c.linked.first?.code ?? k('none'),
        tone: 'ink',
        to: '/complaints/list',
        search: { tab: 'open' },
      },
    cmpNew: () =>
      c && {
        value: String(c.new),
        note: k('cmpNewNote'),
        tone: 'info',
        to: '/complaints/list',
        search: { status: 'NEW' },
      },
    cmpWork: () =>
      c && {
        value: String(c.investigating),
        note: k('cmpWorkNote'),
        tone: 'ink',
        to: '/complaints/list',
        search: { status: 'INVESTIGATING' },
      },
    cmpLate: () =>
      c && {
        value: String(c.late),
        note: k('cmpLateNote'),
        tone: 'bad',
        to: '/complaints/list',
        search: { tab: 'late' },
      },
    cmpDone: () =>
      c && {
        value: String(c.done),
        note: c.avg_days === null ? k('none') : k('avgDays', { n: c.avg_days }),
        tone: 'accent',
        to: '/complaints/report',
      },
    compliance: () =>
      au && {
        value: k('ofTotal', { n: au.compliance.OK, total: au.businesses }),
        note: k('nonNote', { count: au.compliance.NON }),
        tone: 'accent',
        to: '/reports',
      },
    cmpOpen: () =>
      c && {
        value: String(c.open),
        note: k('lateN', { count: c.late }),
        tone: 'warn',
        to: '/complaints/list',
        search: { tab: 'open' },
      },
  }

  return BY_PERSONA[persona].flatMap((id) => {
    const tile = tiles[id]()
    return tile ? [{ id, label: k(`label.${id}`), ...tile }] : []
  })
}
