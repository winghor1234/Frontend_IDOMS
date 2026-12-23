import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import type { Payment } from '../model/types'
import { methodLabel } from './payment-status-chip'

/**
 * ໃບຮັບເງິນ (design `Fin` receipt doc). With a receipt number it is the issued receipt
 * (`.print-area` = the only thing printed); without one it is the preview before verifying.
 */
export function ReceiptDoc({
  p,
  receiptNo,
  date,
  printable,
}: {
  p: Payment
  receiptNo: string
  date: string
  printable?: boolean
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.receipt',
  })
  const o = p.obligations[0]
  const last = p.obligations.at(-1)
  const codes = p.obligations.map((x) => x.code)
  const rows: [string, string][] = [
    [k('payer'), p.company.name],
    ['TIN', p.company.tin],
    [k('obligation'), o ? `${codes.join(', ')} · ${o.type}` : '—'],
    [
      k('cycle'),
      o && last
        ? `${dmy(o.period_start)} – ${dmy(last.period_end)}${codes.length > 1 ? ` (${k('cycles', { n: codes.length })})` : ''}`
        : '—',
    ],
    [k('paidDate'), dmy(p.paid_date)],
    [k('method'), methodLabel(t, p)],
    [k('reference'), p.bank_reference ?? '—'],
  ]
  return (
    <article
      className={`${printable ? 'print-area' : ''} mx-auto max-w-[640px] space-y-4 rounded-lg border bg-white p-8 text-neutral-900`}
    >
      <header className="space-y-1 text-center">
        <strong className="block">{k('org')}</strong>
        <h2 className="m-0 font-bold text-2xl">{k('title')}</h2>
        <small className="text-neutral-500">
          {k('numberDate', { no: receiptNo, date: dmy(date) })}
        </small>
      </header>
      <hr />
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-neutral-500">{label}</dt>
            <dd className="m-0">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between rounded-lg bg-neutral-100 px-4 py-3">
        <span>{k('amount')}</span>
        <strong className="text-xl tabular-nums">{kip(p.amount)}</strong>
      </div>
      <div className="grid grid-cols-2 gap-8 pt-6 text-sm">
        <Sign label={k('payerSign')} />
        <Sign label={k('receiver')} name={p.verified_by?.name} />
      </div>
    </article>
  )
}

function Sign({ label, name }: { label: string; name?: string }) {
  return (
    <div>
      {label}
      <div className="mt-12 border-neutral-400 border-t border-dotted pt-1 text-neutral-500 text-xs">
        {name ?? ' '}
      </div>
    </div>
  )
}
