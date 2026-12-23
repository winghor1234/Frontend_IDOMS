import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { coveredLabel } from '../model/finance.rules'
import type { Payment } from '../model/types'
import { methodLabel, PaymentStatusChip } from './payment-status-chip'

const COLS = 'md:grid-cols-[1.4fr_1fr_1.2fr_0.8fr_1fr_1fr_auto]'

/** Redesign payments table: payer · obligation · method/ref · date · amount · status · open. */
export function PaymentTable({ items }: { items: Payment[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.table',
  })
  return (
    <div className="overflow-hidden">
      <div
        className={`hidden gap-3 bg-muted/60 px-4 py-2 font-semibold text-muted-foreground text-xs md:grid ${COLS}`}
      >
        <div>{k('payer')}</div>
        <div>{k('obligation')}</div>
        <div>{k('method')}</div>
        <div>{k('paidDate')}</div>
        <div className="text-right">{k('amount')}</div>
        <div>{k('status')}</div>
        <div />
      </div>
      {items.map((p) => (
        <PaymentRow key={p.id} p={p} />
      ))}
    </div>
  )
}

function PaymentRow({ p }: { p: Payment }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.table',
  })
  return (
    <div
      className={`grid grid-cols-2 items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0 ${COLS}`}
    >
      <div className="col-span-2 min-w-0 md:col-span-1">
        <Link
          to="/finance/payments/$paymentId"
          params={{ paymentId: p.id }}
          className="font-medium text-primary"
        >
          {p.company.name}
        </Link>
        <small className="block text-muted-foreground">{p.code}</small>
      </div>
      <div>{coveredLabel(p.obligations.map((o) => o.code))}</div>
      <div>
        {methodLabel(t, p)}
        {p.bank_reference && (
          <small className="block text-muted-foreground">
            {p.bank_reference}
          </small>
        )}
      </div>
      <div>{dmy(p.paid_date)}</div>
      <div className="font-semibold tabular-nums md:text-right">
        {kip(p.amount)}
      </div>
      <div>
        <PaymentStatusChip status={p.status} />
      </div>
      <Button asChild variant="outline" size="sm">
        <Link to="/finance/payments/$paymentId" params={{ paymentId: p.id }}>
          {p.status === 'PENDING_VERIFY' ? k('check') : k('open')}
        </Link>
      </Button>
    </div>
  )
}
