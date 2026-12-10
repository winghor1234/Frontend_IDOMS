import { Link, useNavigate } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { useCertificateAction } from '@/modules/certificates/api/queries'
import { CertificateStatusChip } from '@/modules/certificates/components/certificate-doc'
import { errorText } from '@/modules/common/api/errors'
import { dmy, kip } from '@/modules/common/model/constants'
import {
  methodLabel,
  PaymentActions,
} from '@/modules/payments/components/payment-actions'
import { RecordPaymentForm } from '@/modules/payments/components/record-payment-form'
import type { Payment } from '@/modules/payments/model/types'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { useObligationAction } from '../api/queries'
import { type DetailAct, submitGap } from '../model/detail.rules'
import type { ObligationDetail } from '../model/types'
import { ObjectionForm, ObjectionSummary } from './objection-form'
import { ReasonDialog } from './reason-dialog'

/** The prototype's `.card.next`: what happens now, and the buttons that move it on. */
export function NextStepCard({
  o,
  open,
  onVerified,
}: {
  o: ObligationDetail
  /** Open this form right away (`?act=` from the list's row menu). */
  open?: DetailAct
  onVerified: (p: Payment) => void
}) {
  const { t } = useTranslation()
  const canManage = useCan('obligations.manage')
  const canRecord = useCan('payments.record')
  const act = useObligationAction(o.id)
  const [cancelling, setCancelling] = useState(false)
  const [paying, setPaying] = useState(open === 'payment')
  const [objecting, setObjecting] = useState(open === 'objection')
  const [withdrawing, setWithdrawing] = useState(false)
  const pending = o.payments.find((p) => p.status === 'PENDING_VERIFY')
  const [reason, setReason] = useState('')

  async function run(v: Parameters<typeof act.mutateAsync>[0]) {
    const missing = v.kind === 'submit' && submitGap(o)
    if (missing) {
      toast.error(t(`modules.obligations.details.${missing}`))
      return
    }
    try {
      await act.mutateAsync(v)
      toast.success(t('modules.obligations.action.done'))
      setCancelling(false)
      setWithdrawing(false)
      setReason('')
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const spin = act.isPending && (
    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
  )
  // An open ESCALATION request: nothing moves until inspection decides it.
  const escalationPending = o.approval?.type === 'ESCALATION'
  const pendingObjection = o.objections.find((x) => x.status === 'PENDING')
  // "ບັນທຶກຄຳຄັດຄ້ານ / ຂໍຜ່ອນຜັນ" — while money is owed and nothing else waits for approval.
  const objectable =
    canManage &&
    !o.approval &&
    ['NOTIFIED', 'COLLECTING', 'ESCALATED'].includes(o.status)
  // Prototype NEXT: notified/collecting/escalated all lead with "ບັນທຶກການຊຳລະ" (→ VERIFYING).
  const payable =
    canRecord &&
    !escalationPending &&
    ['NOTIFIED', 'COLLECTING', 'ESCALATED'].includes(o.status)

  return (
    <Card className="border-primary border-l-4">
      <CardHeader>
        <span className="text-muted-foreground text-xs">
          {t('modules.obligations.next.title')}
        </span>
        <CardTitle className="text-base">
          {t(`modules.obligations.status.${o.status}`)}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="m-0 text-muted-foreground">
          {t(`modules.obligations.next.${o.status}`)}
        </p>
        <div className="flex flex-wrap gap-2.5">
          {canManage && (o.status === 'DRAFT' || o.status === 'RETURNED') && (
            <>
              <Button
                disabled={act.isPending}
                onClick={() => run({ kind: 'submit' })}
              >
                {spin}
                {o.status === 'DRAFT'
                  ? t('modules.obligations.action.submit')
                  : t('modules.obligations.action.resubmit')}
              </Button>
              <Button asChild variant="outline">
                <Link
                  to="/obligations/$obligationId/edit"
                  params={{ obligationId: o.id }}
                >
                  {t('modules.obligations.details.edit')}
                </Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => setCancelling((v) => !v)}
              >
                {t('modules.obligations.action.cancel')}
              </Button>
            </>
          )}
          {canManage && o.status === 'REVIEW' && (
            <Button variant="outline" onClick={() => setWithdrawing(true)}>
              {t('modules.obligations.withdraw.button')}
            </Button>
          )}
          {(o.status === 'REVIEW' ||
            o.status === 'OBJECTION' ||
            escalationPending) && (
            <Button asChild>
              <Link to="/approvals">
                {t('modules.obligations.action.goApprovals')}
              </Link>
            </Button>
          )}
          {payable && !paying && (
            <Button onClick={() => setPaying(true)}>
              {t('modules.obligations.action.recordPayment')}
            </Button>
          )}
          {canManage && o.status === 'NOTIFIED' && (
            <Button
              variant="outline"
              disabled={act.isPending}
              onClick={() => run({ kind: 'collect' })}
            >
              {t('modules.obligations.action.collect')}
            </Button>
          )}
          {payable && o.status === 'COLLECTING' && (
            <Button
              variant="outline"
              disabled={act.isPending}
              onClick={() => run({ kind: 'escalate' })}
            >
              {t('modules.obligations.action.escalate')}
            </Button>
          )}
          {objectable && !objecting && (
            <Button variant="outline" onClick={() => setObjecting(true)}>
              {t('modules.objections.file')}
            </Button>
          )}
        </div>
        {objectable && objecting && (
          <ObjectionForm o={o} onDone={() => setObjecting(false)} />
        )}
        {o.status === 'OBJECTION' && pendingObjection && (
          <div className="rounded-lg border bg-muted/30 p-3">
            <ObjectionSummary x={pendingObjection} />
          </div>
        )}
        {payable && paying && (
          <RecordPaymentForm o={o} onDone={() => setPaying(false)} />
        )}
        {o.status === 'VERIFYING' && pending && (
          <>
            <p className="m-0 text-sm">
              <b>{pending.code}</b> · {dmy(pending.paid_date)} ·{' '}
              {methodLabel(t, pending)} · <b>{kip(pending.amount)}</b>
            </p>
            <PaymentActions
              p={{
                ...pending,
                recorded_by: pending.created_by,
                company: o.company.name,
                obligation: `${o.code} · ${o.type.name}`,
              }}
              closeLabel={t('modules.finance.verifyClose')}
              onVerified={onVerified}
            />
          </>
        )}
        {o.status === 'CLOSED' && <CertificateStep o={o} />}
        {cancelling && (
          <div className="flex flex-wrap gap-2">
            <Input
              className="min-w-[180px] flex-1"
              placeholder={t('modules.obligations.action.cancelReason')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <Button
              variant="outline"
              className="text-red-600"
              disabled={!reason.trim() || act.isPending}
              onClick={() => run({ kind: 'cancel', reason: reason.trim() })}
            >
              {t('modules.obligations.action.cancel')}
            </Button>
          </div>
        )}
        <ReasonDialog
          open={withdrawing}
          title={t('modules.obligations.withdraw.title')}
          text={t('modules.obligations.withdraw.text')}
          label={t('modules.obligations.withdraw.reason')}
          confirm={t('modules.obligations.withdraw.confirm')}
          busy={act.isPending}
          onCancel={() => setWithdrawing(false)}
          onConfirm={(r) => run({ kind: 'withdraw', reason: r })}
        />
        {escalationPending && (
          <p className="m-0 text-amber-700 text-xs">
            {t('modules.obligations.next.escalationPending')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** CLOSED: "ອອກໃບຢັ້ງຢືນ" (tracking), or the certificate already prepared / issued. */
function CertificateStep({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const canIssue = useCan('certificates.issue')
  const canRead = useCan('certificates.read')
  const act = useCertificateAction()
  const navigate = useNavigate()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })

  if (o.certificate)
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <CertificateStatusChip status={o.certificate.status} />
        {canRead ? (
          <Button asChild variant="outline" size="sm">
            <Link
              to="/certificates/$certificateId"
              params={{ certificateId: o.certificate.id }}
            >
              {k('viewCode', { code: o.certificate.code })}
            </Link>
          </Button>
        ) : (
          <b>{o.certificate.code}</b>
        )}
      </div>
    )
  if (!canIssue) return null
  return (
    <Button
      disabled={act.isPending}
      onClick={async () => {
        try {
          const c = await act.mutateAsync({ kind: 'issue', obligationId: o.id })
          toast.success(k('prepared', { code: c.code }))
          navigate({
            to: '/certificates/$certificateId',
            params: { certificateId: c.id },
          })
        } catch (e) {
          toast.error(errorText(e, t('modules.common.loadError')))
        }
      }}
    >
      {act.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {k('issue')}
    </Button>
  )
}
