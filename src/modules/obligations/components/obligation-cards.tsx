import { useTranslation } from 'react-i18next'

import { formatDate } from '@/core/utils/date'
import { ApprovalTimeline } from '@/modules/approvals/components/approval-timeline'
import {
  DecideBlockNote,
  DecisionBox,
  openStep,
  useDecideBlock,
} from '@/modules/approvals/components/decision-box'
import { dmy, kip } from '@/modules/common/model/constants'
import {
  methodLabel,
  PaymentStatusChip,
} from '@/modules/payments/components/payment-status-chip'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { ObligationDetail } from '../model/types'
import { ObjectionSummary } from './objection-form'

/** Every ຄຳຄັດຄ້ານ / ຂໍຜ່ອນຜັນ on this obligation, newest first. */
export function ObjectionsCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.objections.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {o.objections.map((x) => (
          <div key={x.id} className="border-b pb-3 last:border-b-0 last:pb-0">
            <ObjectionSummary x={x} />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

/** Every payment recorded against this obligation, newest first. */
export function PaymentsCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.finance.payments')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {o.payments.map((p) => (
          <div
            key={p.id}
            className="border-b pb-3 text-sm last:border-b-0 last:pb-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>{p.receipt_no ?? p.code}</b>
              <PaymentStatusChip status={p.status} />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-muted-foreground">
              <span>
                {dmy(p.paid_date)} · {methodLabel(t, p)}
                {p.bank_reference ? ` · ${p.bank_reference}` : ''}
              </span>
              <b className="text-foreground">{kip(p.amount)}</b>
            </div>
            {p.reject_reason && p.status === 'NEED_EVIDENCE' && (
              <small className="text-amber-700">{p.reject_reason}</small>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

/** Status history, newest first. */
export function HistoryCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.obligations.history')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="m-0 list-none p-0">
          {o.history.map((h) => (
            <li
              key={h.id}
              className="relative ml-1.5 border-l-2 pb-4 pl-5 last:pb-0"
            >
              <span className="absolute top-1.5 -left-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
              {t(`modules.obligations.historyAction.${h.action}`, {
                defaultValue: h.action,
              })}
              {h.note ? `: ${h.note}` : ''}
              <small className="block text-muted-foreground">
                {formatDate(h.created_at)}
                {h.actor ? ` · ${h.actor.name}` : ''}
              </small>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/** The latest approval request: its steps, and the decision box for whoever may decide. */
export function ApprovalCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const block = useDecideBlock(o.approval)
  if (o.approval_history.length === 0) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.obligations.approval')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ApprovalTimeline request={o.approval_history[0]} />
        <DecideBlockNote block={block} />
        {block === null && o.approval && (
          <DecisionBox entityId={o.id} step={openStep(o.approval)} />
        )}
      </CardContent>
    </Card>
  )
}
