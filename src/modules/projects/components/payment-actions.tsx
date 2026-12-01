import { CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { errorText, usePaymentDecision } from '../api/queries'
import { dmy } from '../model/constants'
import { kip } from '../model/obligation-types'
import type { Payment, PaymentStatus } from '../model/payment-types'
import { Chip, type Tone } from './status-chip'

const TONE: Record<PaymentStatus, Tone> = {
  PENDING_VERIFY: 'info',
  NEED_EVIDENCE: 'warn',
  VERIFIED: 'ok',
  REJECTED: 'bad',
}

export function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={TONE[status]}>
      {t(`modules.finance.paymentStatus.${status}`)}
    </Chip>
  )
}

/** What the receipt preview needs — a full `Payment`, or one rebuilt from an obligation. */
export interface PaymentSummary {
  id: string
  code: string
  amount: string
  paid_date: string
  channel: Payment['channel']
  bank: string | null
  bank_reference: string | null
  recorded_by: string | null
  company: string
  obligation: string
}

export const methodLabel = (
  t: (k: string) => string,
  p: { channel: string; bank: string | null }
) =>
  `${t(`modules.finance.channel.${p.channel}`)}${p.bank ? ` · ${p.bank.replace('_', ' ')}` : ''}`

/**
 * Finance's two buttons (prototype `verifying`): "ຢືນຢັນເງິນ ແລະອອກໃບຮັບ" opens the receipt
 * preview (`rcpHtml`) and, on confirm, the result (`rcdHtml`); "ຂໍຫຼັກຖານເພີ່ມ" asks for a reason.
 * Hidden without `payments.verify`; the recorder of a payment sees why they cannot verify it.
 */
export function PaymentActions({
  p,
  closeLabel,
  extra,
  onVerified,
}: {
  p: PaymentSummary
  /** Button text — "…ແລະປິດພັນທະ" on the obligation page, "…ແລະອອກໃບຮັບ" in the queue. */
  closeLabel?: string
  extra?: React.ReactNode
  /** Gets the verified payment — the page shows `VerifiedDialog` with it. */
  onVerified: (p: Payment) => void
}) {
  const { t } = useTranslation()
  const canVerify = useCan('payments.verify')
  const userId = authStore((s) => s.user?.id)
  const decide = usePaymentDecision()
  const [preview, setPreview] = useState(false)
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.finance.${s}`, o)

  if (!canVerify)
    return extra ? <div className="flex gap-2">{extra}</div> : null
  const own = !!userId && p.recorded_by === userId

  async function verify() {
    try {
      const verified = await decide.mutateAsync({ id: p.id, kind: 'verify' })
      setPreview(false)
      onVerified(verified)
    } catch (e) {
      toast.error(errorText(e, t('modules.projects.common.loadError')))
    }
  }

  async function needEvidence() {
    try {
      await decide.mutateAsync({
        id: p.id,
        kind: 'needEvidence',
        reason: reason.trim(),
      })
      toast.success(t('modules.obligations.action.done'))
      setAsking(false)
      setReason('')
    } catch (e) {
      toast.error(errorText(e, t('modules.projects.common.loadError')))
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button disabled={own} onClick={() => setPreview(true)}>
          {closeLabel ?? k('verify')}
        </Button>
        <Button
          variant="outline"
          disabled={own}
          onClick={() => setAsking((v) => !v)}
        >
          {k('needEvidence')}
        </Button>
        {extra}
      </div>
      {own && (
        <p className="m-0 text-muted-foreground text-xs">{k('ownPayment')}</p>
      )}
      {asking && (
        <div className="flex flex-wrap gap-2">
          <Input
            className="min-w-[180px] flex-1"
            placeholder={k('needEvidenceReason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            variant="outline"
            disabled={!reason.trim() || decide.isPending}
            onClick={needEvidence}
          >
            {k('send')}
          </Button>
        </div>
      )}

      {/* Receipt preview → confirm */}
      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-w-md">
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="text-primary">
              {k('receipt.title')}
            </DialogTitle>
            <DialogDescription>
              {k('receipt.number', {
                date: dmy(new Date().toISOString().slice(0, 10)),
              })}
            </DialogDescription>
          </DialogHeader>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">{k('receipt.payer')}</dt>
            <dd className="m-0 text-right font-bold">{p.company}</dd>
            <dt className="text-muted-foreground">{k('receipt.obligation')}</dt>
            <dd className="m-0 text-right">{p.obligation}</dd>
            <dt className="text-muted-foreground">{k('receipt.paidDate')}</dt>
            <dd className="m-0 text-right">{dmy(p.paid_date)}</dd>
            <dt className="text-muted-foreground">{k('receipt.method')}</dt>
            <dd className="m-0 text-right">{methodLabel(t, p)}</dd>
            {p.bank_reference && (
              <>
                <dt className="text-muted-foreground">
                  {k('receipt.reference')}
                </dt>
                <dd className="m-0 text-right">{p.bank_reference}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{k('receipt.amount')}</dt>
            <dd className="m-0 text-right font-bold text-primary">
              {kip(p.amount)}
            </dd>
          </dl>
          <p className="m-0 text-muted-foreground text-xs">
            {k('receipt.hint')}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreview(false)}>
              {k('receipt.cancel')}
            </Button>
            <Button onClick={verify} disabled={decide.isPending}>
              {decide.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {k('receipt.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/**
 * The prototype's `rcdHtml` ("ປິດພັນທະແລ້ວ"). Rendered by the PAGE, not by `PaymentActions`:
 * a verified payment leaves the queue (and the obligation leaves VERIFYING), which unmounts
 * the buttons that opened it.
 */
export function VerifiedDialog({
  payment,
  onClose,
}: {
  payment: Payment | null
  onClose: () => void
}) {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.finance.receipt.${s}`, o)
  const closed = payment?.obligations.every((o) => o.status === 'CLOSED')
  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle>
            {closed ? k('closedTitle') : k('receivedTitle')}
          </DialogTitle>
          <DialogDescription>
            <b className="block text-foreground">{payment?.company.name}</b>
            {payment &&
              k('issued', {
                no: payment.receipt_no,
                amount: kip(payment.amount),
              })}
          </DialogDescription>
        </DialogHeader>
        {closed && (
          <p className="m-0 text-muted-foreground text-sm">{k('nextCert')}</p>
        )}
        <DialogFooter className="sm:justify-center">
          <Button onClick={onClose}>{k('ok')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
