import { describe, expect, it } from 'vitest'
import {
  agingRows,
  matchKind,
  matchOf,
  monthBars,
  recentMonths,
  recordProblems,
} from '../finance.rules'
import type { PaymentObligation } from '../types'

const ob = (patch: Partial<PaymentObligation> = {}): PaymentObligation => ({
  id: '1',
  code: 'OB-1',
  status: 'VERIFYING',
  type: 't',
  project: { id: '1', code: 'P', name: 'p' },
  amount: '0',
  obligation_amount: '1000',
  waived_total: '0',
  paid_total: '200',
  balance: '800',
  due_date: '2026-12-31',
  period_start: '2026-12-01',
  period_end: '2026-12-31',
  ...patch,
})

describe('finance rules', () => {
  it('compares an amount with the balance', () => {
    expect(matchKind(800, 800)).toBe('FULL')
    expect(matchKind(300, 800)).toBe('PARTIAL')
    expect(matchKind(900, 800)).toBe('OVER')
  })

  it('shows a pending payment against the current balance', () => {
    expect(matchOf({ amount: '300', status: 'PENDING_VERIFY' }, ob())).toEqual({
      kind: 'PARTIAL',
      due: 1000,
      paidBefore: 200,
      remain: 500,
    })
  })

  it('takes a verified payment back out of the obligation figures', () => {
    const o = ob({ paid_total: '1000', balance: '0' })
    expect(matchOf({ amount: '800', status: 'VERIFIED' }, o)).toEqual({
      kind: 'FULL',
      due: 1000,
      paidBefore: 200,
      remain: 0,
    })
  })

  it('scales the monthly bars to the biggest month', () => {
    const bars = monthBars([
      { month: '2026-11', received: '50', pending: '50' },
      { month: '2026-12', received: '0', pending: '0' },
    ])
    expect(bars.map((b) => [b.height, b.receivedPct])).toEqual([
      [100, 50],
      [0, 0],
    ])
  })

  it('gives each aging bucket its share', () => {
    const rows = agingRows({
      NOT_DUE: '1',
      D1_30: '3',
      D31_90: '0',
      D90_PLUS: '0',
    })
    expect(rows.map((r) => r.pct)).toEqual([25, 75, 0, 0])
  })

  it('lists what the record form lacks', () => {
    const f = {
      obligationId: '1',
      amount: 900,
      date: '2026-12-16',
      reference: '',
      evidence: false,
    }
    expect(recordProblems(f, 800, '2026-12-15')).toEqual([
      'amount',
      'date',
      'reference',
      'evidence',
    ])
    expect(
      recordProblems(
        {
          ...f,
          amount: 800,
          date: '2026-12-15',
          reference: 'R',
          evidence: true,
        },
        800,
        '2026-12-15'
      )
    ).toEqual([])
  })

  it('lists recent months newest first across a year end', () => {
    expect(recentMonths('2027-01-20', 3)).toEqual([
      '2027-01',
      '2026-12',
      '2026-11',
    ])
  })
})
