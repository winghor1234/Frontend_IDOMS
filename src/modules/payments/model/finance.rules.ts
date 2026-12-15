import type {
  AgingBucket,
  FinanceSummary,
  PaymentChannel,
  PaymentObligation,
  PaymentStatus,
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
  const amount = Number(p.amount)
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
  },
  balance: number | undefined,
  today: string
): RecordProblem[] {
  const out: RecordProblem[] = []
  if (!f.obligationId) out.push('obligation')
  if (f.amount <= 0 || (balance !== undefined && f.amount > balance))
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
