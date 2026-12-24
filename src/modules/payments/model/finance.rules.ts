import type {
  AgingBucket,
  BankCode,
  FinanceSummary,
  PayableOption,
  PaymentChannel,
  PaymentObligation,
  PaymentStatus,
  PayTerms,
  PrepayInfo,
} from './types'

/** How a payment compares with what the obligation still owes. */
export type MatchKind = 'FULL' | 'PARTIAL' | 'OVER'

export const matchKind = (amount: number, balance: number): MatchKind =>
  amount === balance ? 'FULL' : amount < balance ? 'PARTIAL' : 'OVER'

/**
 * "ກວດຍອດກັບພັນທະ": paid before this payment and what is left after it. A verified payment is
 * already inside `paid_total` / `balance`; any other one is not.
 */
export function matchOf(
  p: { amount: string; status: PaymentStatus },
  o: PaymentObligation
) {
  // The part of the payment that went to THIS obligation (a prepayment splits over several).
  const amount = Number(o.amount)
  const applied = p.status === 'VERIFIED'
  const balanceBefore = Number(o.balance) + (applied ? amount : 0)
  return {
    kind: matchKind(amount, balanceBefore),
    due: Number(o.obligation_amount) - Number(o.waived_total),
    paidBefore: Number(o.paid_total) - (applied ? amount : 0),
    remain: Math.max(0, balanceBefore - amount),
  }
}

/** Monthly bars: each month's height against the biggest month, and its two parts. */
export function monthBars(months: FinanceSummary['months']) {
  const totals = months.map((m) => Number(m.received) + Number(m.pending))
  const max = Math.max(1, ...totals)
  return months.map((m, i) => ({
    month: m.month,
    total: totals[i] ?? 0,
    height: Math.round(((totals[i] ?? 0) / max) * 100),
    receivedPct: totals[i] ? (Number(m.received) / (totals[i] ?? 1)) * 100 : 0,
  }))
}

/** "ອາຍຸຍອດຄ້າງ": each bucket's share of the open total. */
export function agingRows(aging: Record<AgingBucket, string>) {
  const entries = Object.entries(aging) as [AgingBucket, string][]
  const total = entries.reduce((n, [, v]) => n + Number(v), 0)
  return entries.map(([bucket, v]) => ({
    bucket,
    amount: Number(v),
    pct: total ? Math.round((Number(v) / total) * 100) : 0,
  }))
}

export type RecordProblem =
  | 'obligation'
  | 'amount'
  | 'date'
  | 'reference'
  | 'evidence'

/** What the record form still lacks before it can be sent to finance. */
export function recordProblems(
  f: {
    obligationId: string
    amount: number
    date: string
    reference: string
    evidence: boolean
    /** Paying months ahead must pay every cycle in full. */
    ahead?: boolean
  },
  balance: number | undefined,
  today: string
): RecordProblem[] {
  const out: RecordProblem[] = []
  if (!f.obligationId) out.push('obligation')
  if (
    f.amount <= 0 ||
    (balance !== undefined && f.amount > balance) ||
    (f.ahead && f.amount !== balance)
  )
    out.push('amount')
  if (!f.date || f.date > today) out.push('date')
  if (!f.reference.trim()) out.push('reference')
  if (!f.evidence) out.push('evidence')
  return out
}

/** Cash and "other" have no bank; TaxRIS and transfers carry a reference number. */
export const usesBank = (c: PaymentChannel) => c === 'BANK_TRANSFER'

export const isImage = (contentType: string | null | undefined) =>
  Boolean(contentType?.startsWith('image/'))

/** The last `n` months ending with `today`'s, newest first (`YYYY-MM`). */
export function recentMonths(today: string, n: number): string[] {
  const [y, m] = today.split('-').map(Number) as [number, number]
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7)
  )
}

/** Cycles a choice of months covers: this one + the ones bought ahead (6 months monthly = 6). */
export const cyclesOf = (months: number, prepay: PrepayInfo | null): number =>
  months > 1 && prepay ? months / prepay.cycle_months : 1

/** What is owed for a choice: this obligation's balance + each next cycle's amount. */
export const prepayTotal = (
  o: { balance: string; prepay: PrepayInfo | null },
  months: number
): number =>
  Number(o.balance) +
  (cyclesOf(months, o.prepay) - 1) * Number(o.prepay?.cycle_amount ?? 0)

/** The choices offered: this cycle only, then the months the server allows. */
export const monthChoices = (prepay: PrepayInfo | null): number[] => [
  1,
  ...(prepay?.months ?? []),
]

/** The registration's "ຮອບຊຳລະ" when it is offered, else this cycle only. */
export const defaultMonths = (prepay: PrepayInfo | null): number =>
  prepay?.plan_months && prepay.months.includes(prepay.plan_months)
    ? prepay.plan_months
    : 1

/**
 * What picking an obligation fills in: section 5's months (when offered), channel and bank, and the
 * amount those months owe. A field section 5 left empty keeps the form's current value.
 */
export function recordDefaults(
  o: PayableOption,
  current: { channel: PaymentChannel; bank: BankCode }
): { months: number; amount: string; channel: PaymentChannel; bank: BankCode } {
  const months = defaultMonths(o.prepay)
  return {
    months,
    amount: String(prepayTotal(o, months)),
    channel: o.terms.channel ?? current.channel,
    bank: o.terms.bank ?? current.bank,
  }
}

/** The chosen channel / bank is not what section 5 says (null = section 5 has no channel). */
export const differsFromTerms = (
  terms: PayTerms,
  v: { channel: PaymentChannel; bank: BankCode }
): boolean =>
  terms.channel !== null &&
  (v.channel !== terms.channel ||
    (usesBank(v.channel) && terms.bank !== null && v.bank !== terms.bank))

/** "OB-2612-011 +5" — a payment that covers several cycles. */
export const coveredLabel = (codes: string[]): string =>
  codes.length > 1 ? `${codes[0]} +${codes.length - 1}` : (codes[0] ?? '—')
