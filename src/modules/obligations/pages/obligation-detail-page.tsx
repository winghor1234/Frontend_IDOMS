import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { formatDate } from '@/core/utils/date'
import { ApprovalTimeline } from '@/modules/approvals/components/approval-timeline'
import {
  DecideBlockNote,
  DecisionBox,
  useDecideBlock,
} from '@/modules/approvals/components/decision-box'
import { useCertificateAction } from '@/modules/certificates/api/queries'
import { CertificateStatusChip } from '@/modules/certificates/components/certificate-doc'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { Chip } from '@/modules/common/components/status-chip'
import { Stepper } from '@/modules/common/components/stepper'
import { dmy, kip } from '@/modules/common/model/constants'
import {
  methodLabel,
  PaymentActions,
  PaymentStatusChip,
  VerifiedDialog,
} from '@/modules/payments/components/payment-actions'
import { RecordPaymentForm } from '@/modules/payments/components/record-payment-form'
import type { Payment } from '@/modules/payments/model/types'
import { RemindersCard } from '@/modules/reminders/components/reminders-card'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import {
  useObligationAction,
  useObligationQuery,
  useObligationTypesQuery,
  useUpdateObligation,
} from '../api/queries'
import { ObjectionForm, ObjectionSummary } from '../components/objection-form'
import { ObligationStatusChip } from '../components/obligation-status-chip'
import { type ObligationDetail, STAGE_COUNT, STAGES } from '../model/types'

/** One obligation — prototype `detail`: stage bar, next-step card, history, details. */
export function ObligationDetailPage() {
  const { t } = useTranslation()
  const { obligationId } = useParams({
    from: '/_app/obligations/$obligationId',
  })
  const {
    data: o,
    isLoading,
    isError,
    refetch,
  } = useObligationQuery(obligationId)
  const block = useDecideBlock(o?.approval)
  const [verified, setVerified] = useState<Payment | null>(null)

  if (isLoading) return <LoadingState />
  if (isError || !o)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )

  const stage =
    o.stage === null ? -1 : o.status === 'CLOSED' ? STAGE_COUNT : o.stage

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/obligations">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('modules.obligations.back')}
        </Link>
      </Button>

      <div>
        <h1 className="m-0 font-bold text-2xl">{o.company.name}</h1>
        <p className="mt-1 mb-0 flex flex-wrap items-center gap-1.5 text-muted-foreground">
          {o.code} · {o.type.name} · <ObligationStatusChip status={o.status} />
          {o.auto && <Chip tone="accent">{t('modules.obligations.auto')}</Chip>}
        </p>
      </div>

      <Stepper
        steps={STAGES.map((s) => t(`modules.obligations.stage.${s}`))}
        current={stage}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <NextStepCard o={o} onVerified={setVerified} />

          {o.approval_history.length > 0 && (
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
                  <DecisionBox entityId={o.id} />
                )}
              </CardContent>
            </Card>
          )}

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
                    <span className="absolute top-1.5 -left-[6px] h-2.5 w-2.5 rounded-full bg-primary" />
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
        </div>

        <div className="space-y-5">
          <DetailsCard o={o} />
          {o.objections.length > 0 && <ObjectionsCard o={o} />}
          <RemindersCard o={o} />
          {o.payments.length > 0 && <PaymentsCard o={o} />}
        </div>
      </div>
      <VerifiedDialog payment={verified} onClose={() => setVerified(null)} />
    </div>
  )
}

/** Every ຄຳຄັດຄ້ານ / ຂໍຜ່ອນຜັນ on this obligation, newest first. */
function ObjectionsCard({ o }: { o: ObligationDetail }) {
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
function PaymentsCard({ o }: { o: ObligationDetail }) {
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

/** The prototype's `.card.next`: what happens now, and the buttons that move it on. */
function NextStepCard({
  o,
  onVerified,
}: {
  o: ObligationDetail
  onVerified: (p: Payment) => void
}) {
  const { t } = useTranslation()
  const canManage = useCan('obligations.manage')
  const canRecord = useCan('payments.record')
  const act = useObligationAction(o.id)
  const [cancelling, setCancelling] = useState(false)
  const [paying, setPaying] = useState(false)
  const [objecting, setObjecting] = useState(false)
  const pending = o.payments.find((p) => p.status === 'PENDING_VERIFY')
  const [reason, setReason] = useState('')

  async function run(v: Parameters<typeof act.mutateAsync>[0]) {
    if (v.kind === 'submit' && Number(o.amount) <= 0) {
      toast.error(t('modules.obligations.details.amountRequired'))
      return
    }
    try {
      await act.mutateAsync(v)
      toast.success(t('modules.obligations.action.done'))
      setCancelling(false)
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
    <Card className="border-2 border-primary">
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.obligations.next.title')}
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
              <Button
                variant="outline"
                onClick={() => setCancelling((v) => !v)}
              >
                {t('modules.obligations.action.cancel')}
              </Button>
            </>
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
  const k = (s: string, v?: Record<string, unknown>) =>
    t(`modules.certificates.${s}`, v)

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

/** Right column (`ລາຍລະອຽດ`): read-only `dl`, or an edit form while DRAFT / RETURNED. */
function DetailsCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const canEdit = useCan('obligations.manage') && o.editable
  const [editing, setEditing] = useState(false)
  const k = (s: string) => t(`modules.obligations.details.${s}`)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        {canEdit && !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            {k('edit')}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {editing ? (
          <EditForm o={o} onDone={() => setEditing(false)} />
        ) : (
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">{k('amount')}</dt>
            <dd className="m-0 text-right font-bold">{kip(o.amount)}</dd>
            {o.balance !== o.amount && (
              <>
                <dt className="text-muted-foreground">{k('balance')}</dt>
                <dd className="m-0 text-right">{kip(o.balance)}</dd>
              </>
            )}
            {o.waived_total !== '0' && (
              <>
                <dt className="text-muted-foreground">{k('waived')}</dt>
                <dd className="m-0 text-right">{kip(o.waived_total)}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{k('due')}</dt>
            <dd className="m-0 text-right">
              {dmy(o.due_date)}
              {o.overdue && (
                <small className="ml-1 text-red-600">
                  {t('modules.obligations.overdue')}
                </small>
              )}
            </dd>
            <dt className="text-muted-foreground">{k('type')}</dt>
            <dd className="m-0 text-right">{o.type.name}</dd>
            <dt className="text-muted-foreground">{k('period')}</dt>
            <dd className="m-0 text-right">
              {dmy(o.period_start)} – {dmy(o.period_end)}
            </dd>
            <dt className="text-muted-foreground">{k('project')}</dt>
            <dd className="m-0 text-right">
              <Link
                to="/projects/$projectId"
                params={{ projectId: o.project.id }}
                className="text-primary"
              >
                {o.project.code} {o.project.name}
              </Link>
            </dd>
            <dt className="text-muted-foreground">{k('tin')}</dt>
            <dd className="m-0 text-right">{o.company.tin}</dd>
            {o.note && (
              <>
                <dt className="text-muted-foreground">{k('note')}</dt>
                <dd className="m-0 text-right">{o.note}</dd>
              </>
            )}
          </dl>
        )}
      </CardContent>
    </Card>
  )
}

function EditForm({ o, onDone }: { o: ObligationDetail; onDone: () => void }) {
  const { t } = useTranslation()
  const types = useObligationTypesQuery()
  const update = useUpdateObligation(o.id)
  const [amount, setAmount] = useState(o.amount === '0' ? '' : o.amount)
  const [due, setDue] = useState(o.due_date)
  const [typeId, setTypeId] = useState(o.type.id)
  const [periodStart, setPeriodStart] = useState(o.period_start)
  const [periodEnd, setPeriodEnd] = useState(o.period_end)
  const [note, setNote] = useState(o.note ?? '')
  const k = (s: string) => t(`modules.obligations.details.${s}`)

  async function save() {
    try {
      await update.mutateAsync({
        amount: Number(amount.replace(/\D/g, '') || 0),
        due_date: due,
        obligation_type_id: typeId,
        period_start: periodStart,
        period_end: periodEnd,
        note: note.trim() || null,
      })
      toast.success(t('modules.obligations.action.done'))
      onDone()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="space-y-4">
      <FormGrid>
        <Field label={`${k('amount')} (₭)`} full htmlFor="ob-amount">
          <Input
            id="ob-amount"
            inputMode="numeric"
            value={amount ? Number(amount).toLocaleString('en-US') : ''}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
          />
        </Field>
        <Field label={k('type')} htmlFor="ob-type">
          <SimpleSelect
            id="ob-type"
            value={typeId}
            onChange={setTypeId}
            options={(types.data?.items ?? []).map((ty) => ({
              value: ty.id,
              label: ty.name,
            }))}
          />
        </Field>
        <Field label={k('due')} htmlFor="ob-due">
          <Input
            id="ob-due"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </Field>
        <Field label={`${k('period')} (1)`} htmlFor="ob-ps">
          <Input
            id="ob-ps"
            type="date"
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
          />
        </Field>
        <Field label={`${k('period')} (2)`} htmlFor="ob-pe">
          <Input
            id="ob-pe"
            type="date"
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
          />
        </Field>
        <Field label={k('note')} full htmlFor="ob-note">
          <Input
            id="ob-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </FormGrid>
      <div className="flex gap-2">
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {k('save')}
        </Button>
        <Button variant="outline" onClick={onDone}>
          {k('cancel')}
        </Button>
      </div>
    </div>
  )
}
