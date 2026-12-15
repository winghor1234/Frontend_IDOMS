import { Link } from '@tanstack/react-router'
import { Lock, Receipt, Send } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ReasonDialog } from '@/modules/common/components/reason-dialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { usePaymentWrite } from '../api/queries'
import { useSlip } from '../hooks/use-slip'
import type { Payment, PaymentDetail } from '../model/types'
import { SlipField } from './slip-field'
import { VerifyDialog } from './verify-dialog'

type SendBack = 'needEvidence' | 'reject'

/** Aside "ຂັ້ນຕອນຕໍ່ໄປ" of a payment: finance decides; tracking resends; done ones link onward. */
export function PaymentNextStep({
  p,
  onVerified,
}: {
  p: PaymentDetail
  onVerified: (p: Payment) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const canRecord = useCan('payments.record')
  if (p.status === 'PENDING_VERIFY')
    return <FinanceDecision p={p} onVerified={onVerified} />
  if (p.status === 'NEED_EVIDENCE')
    return canRecord ? (
      <Resubmit p={p} />
    ) : (
      <p className="m-0 text-muted-foreground">{k('next.waitTracking')}</p>
    )
  if (p.status === 'VERIFIED')
    return (
      <>
        <p className="m-0 text-muted-foreground">
          {k('detail.verified', { no: p.receipt_no })}
        </p>
        <Button asChild variant="outline">
          <Link to="/finance/receipts/$paymentId" params={{ paymentId: p.id }}>
            <Receipt className="mr-2 size-4" />
            {k('viewReceipt')}
          </Link>
        </Button>
      </>
    )
  return (
    <>
      <p className="m-0 text-muted-foreground">{k('next.closed')}</p>
      {canRecord && p.obligations[0] && (
        <Button asChild variant="outline">
          <Link
            to="/finance/record"
            search={{ obligation: p.obligations[0].id }}
          >
            {k('next.recordAgain')}
          </Link>
        </Button>
      )}
    </>
  )
}

/** Verify (receipt preview first), ask for more evidence, or reject — never your own payment. */
function FinanceDecision({
  p,
  onVerified,
}: {
  p: PaymentDetail
  onVerified: (p: Payment) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const canVerify = useCan('payments.verify')
  const userId = authStore((s) => s.user?.id)
  const write = usePaymentWrite()
  const [verifying, setVerifying] = useState(false)
  const [sendBack, setSendBack] = useState<SendBack | null>(null)

  if (!canVerify)
    return (
      <Banner tone="warn" icon={Lock}>
        {k('next.financeOnly')}
      </Banner>
    )
  if (p.recorded_by?.id === userId)
    return <p className="m-0 text-muted-foreground">{k('ownPayment')}</p>

  const decide = (reason: string) =>
    sendBack &&
    write.mutate(
      { kind: sendBack, id: p.id, reason },
      {
        onSuccess: () => {
          setSendBack(null)
          toast.success(k(`next.done.${sendBack}`))
        },
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )

  return (
    <>
      <p className="m-0 text-muted-foreground">{k('detail.checkHint')}</p>
      <Button onClick={() => setVerifying(true)}>
        <Receipt className="mr-2 size-4" />
        {k('verify')}
      </Button>
      <Button variant="outline" onClick={() => setSendBack('needEvidence')}>
        {k('needEvidence')}
      </Button>
      <Button
        variant="outline"
        className="text-(--tone-bad)"
        onClick={() => setSendBack('reject')}
      >
        {k('reject')}
      </Button>
      <VerifyDialog
        p={p}
        open={verifying}
        onClose={() => setVerifying(false)}
        onVerified={(v) => {
          setVerifying(false)
          onVerified(v)
        }}
      />
      <ReasonDialog
        open={sendBack !== null}
        title={k(`next.${sendBack ?? 'needEvidence'}.title`)}
        text={k(`next.${sendBack ?? 'needEvidence'}.text`)}
        label={k('next.reason')}
        confirm={k(`next.${sendBack ?? 'needEvidence'}.confirm`)}
        quick={[
          k('next.quick.amount'),
          k('next.quick.unclear'),
          k('next.quick.notFound'),
        ]}
        danger={sendBack === 'reject'}
        busy={write.isPending}
        onCancel={() => setSendBack(null)}
        onConfirm={decide}
      />
    </>
  )
}

/** Tracking answers "ຂໍຫຼັກຖານເພີ່ມ": a new slip (and the reference, if it was wrong). */
function Resubmit({ p }: { p: PaymentDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const write = usePaymentWrite()
  const slip = useSlip()
  const [reference, setReference] = useState(p.bank_reference ?? '')

  const send = () =>
    slip.slip &&
    write.mutate(
      {
        kind: 'resubmit',
        id: p.id,
        body: {
          evidence_file_id: slip.slip.id,
          bank_reference: reference.trim() || undefined,
        },
      },
      {
        onSuccess: () => toast.success(k('next.resent')),
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )

  return (
    <>
      <p className="m-0 text-muted-foreground">{k('next.resendHint')}</p>
      <SlipField slip={slip} />
      <Input
        aria-label={k('record.reference')}
        placeholder={k('record.reference')}
        maxLength={64}
        value={reference}
        onChange={(e) => setReference(e.target.value)}
      />
      <Button disabled={!slip.slip || write.isPending} onClick={send}>
        <Send className="mr-2 size-4" />
        {k('next.resend')}
      </Button>
    </>
  )
}
