import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { useApprovalsQuery } from '@/modules/approvals/api/queries'
import { decideBlockFor } from '@/modules/approvals/components/decision-box'
import {
  useCertificateSummaryQuery,
  useCertificatesQuery,
  useCertificatesReadyQuery,
} from '@/modules/certificates/api/queries'
import { CertificateStatusChip } from '@/modules/certificates/components/certificate-doc'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, EXPIRY_WARN_DAYS, kip } from '@/modules/common/model/constants'
import {
  useObligationStatsQuery,
  useObligationsQuery,
} from '@/modules/obligations/api/queries'
import { ObligationStatusChip } from '@/modules/obligations/components/obligation-status-chip'
import type { ObligationListItem } from '@/modules/obligations/model/types'
import {
  useFinanceSummaryQuery,
  usePaymentsQuery,
} from '@/modules/payments/api/queries'
import { useProjectsQuery } from '@/modules/projects/api/queries'
import type { TodoItem } from '../components/todo-row'
import { type Focus, focusOf } from '../model/focus'

const obligationItem = (o: ObligationListItem): TodoItem => ({
  key: `o${o.id}`,
  title: o.company.name,
  sub: `${o.code} · ${o.type.name}`,
  chip: <ObligationStatusChip status={o.status} />,
  date: dmy(o.due_date),
  stage: o.stage ?? 0,
  link: { obligationId: o.id },
})

/** The data behind the dashboard: only what the signed-in user's focus needs is fetched. */
export function useOverview() {
  const { t } = useTranslation()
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

  // Requests whose OPEN step this user may decide.
  const mine = (approvals.data?.items ?? []).filter(
    (r) => decideBlockFor(r, userId, permissions) === null
  )

  const rows: TodoItem[] = []
  if (is('review', 'approve'))
    for (const r of mine)
      rows.push({
        key: `a${r.id}`,
        title: r.title ?? r.entity_id,
        sub: r.ref ?? '',
        chip: <Chip tone="info">{t(`modules.approvals.type.${r.type}`)}</Chip>,
        date: dmy(r.submitted_at.slice(0, 10)),
        stage: 1,
        link: { obligationId: r.entity_id },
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
        rows.push(obligationItem(o))
      }
  }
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
    for (const o of overdue.data?.items ?? []) rows.push(obligationItem(o))

  return {
    focus,
    is,
    has,
    rows,
    mineCount: mine.length,
    pendingTotal: approvals.data?.total,
    stats: stats.data,
    money: money.data,
    certSummary: certSummary.data,
    expiringTotal: expiring.data?.total,
  }
}
