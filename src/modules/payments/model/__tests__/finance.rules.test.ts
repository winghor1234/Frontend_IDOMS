import { describe, expect, it } from 'vitest'
import {
  agingRows,
  coveredLabel,
  cyclesOf,
  defaultMonths,
  differsFromTerms,
  matchKind,
  matchOf,
  monthBars,
  monthChoices,
  prepayTotal,
  recentMonths,
  recordDefaults,
  recordProblems,
} from '../finance.rules'
import type { PayableOption, PaymentObligation } from '../types'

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
    expect(
      matchOf(
        { amount: '300', status: 'PENDING_VERIFY' },
        ob({ amount: '300' })
      )
    ).toEqual({
      kind: 'PARTIAL',
      due: 1000,
      paidBefore: 200,
      remain: 500,
    })
  })

  it('takes a verified payment back out of the obligation figures', () => {
    const o = ob({ amount: '800', paid_total: '1000', balance: '0' })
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

  it('uses only the part of a prepayment that went to this obligation', () => {
    expect(
      matchOf(
        { amount: '5000', status: 'PENDING_VERIFY' },
        ob({ amount: '800' })
      ).kind
    ).toBe('FULL')
  })

  it('prices months ahead from the balance and the next cycles', () => {
    const prepay = {
      months: [6, 12],
      cycle_amount: '1000',
      cycle_months: 1,
      plan_months: 6,
    }
    expect(cyclesOf(6, prepay)).toBe(6)
    expect(prepayTotal({ balance: '400', prepay }, 1)).toBe(400)
    expect(prepayTotal({ balance: '400', prepay }, 6)).toBe(5400)
    expect(
      prepayTotal(
        {
          balance: '3000',
          prepay: { ...prepay, cycle_amount: '3000', cycle_months: 3 },
        },
        12
      )
    ).toBe(12000)
    expect(monthChoices(prepay)).toEqual([1, 6, 12])
    expect(monthChoices(null)).toEqual([1])
    expect(defaultMonths(prepay)).toBe(6)
    expect(defaultMonths({ ...prepay, plan_months: 12, months: [6] })).toBe(1)
  })

  it('asks a payment ahead for the full amount', () => {
    const f = {
      obligationId: '1',
      amount: 300,
      date: '2026-12-01',
      reference: 'R',
      evidence: true,
      ahead: true,
    }
    expect(recordProblems(f, 5400, '2026-12-15')).toEqual(['amount'])
    expect(recordProblems({ ...f, amount: 5400 }, 5400, '2026-12-15')).toEqual(
      []
    )
  })

  it('labels a payment that covers several cycles', () => {
    expect(coveredLabel(['OB-1', 'OB-2', 'OB-3'])).toBe('OB-1 +2')
    expect(coveredLabel(['OB-1'])).toBe('OB-1')
    expect(coveredLabel([])).toBe('—')
  })
})

describe('section 5 defaults', () => {
  const option = (terms: PayableOption['terms']): PayableOption => ({
    id: '1',
    code: 'OB-2612-0001',
    company: 'A',
    type: 'T',
    amount: '6000',
    paid_total: '0',
    balance: '6000',
    due_date: '2026-12-15',
    period_start: '2026-12-01',
    period_end: '2026-12-31',
    prepay: {
      months: [6, 12],
      cycle_amount: '6000',
      cycle_months: 1,
      plan_months: 6,
    },
    terms,
  })
  const current = { channel: 'BANK_TRANSFER', bank: 'BCEL' } as const

  it('fills months, amount, channel and bank from section 5', () => {
    expect(
      recordDefaults(
        option({ channel: 'BANK_TRANSFER', bank: 'LDB', plan_months: 6 }),
        current
      )
    ).toEqual({
      months: 6,
      amount: '36000',
      channel: 'BANK_TRANSFER',
      bank: 'LDB',
    })
    expect(
      recordDefaults(
        option({ channel: 'CASH', bank: null, plan_months: null }),
        current
      )
    ).toMatchObject({
      channel: 'CASH',
      bank: 'BCEL',
    })
  })

  it('keeps the form values when section 5 is empty', () => {
    expect(
      recordDefaults(
        option({ channel: null, bank: null, plan_months: null }),
        current
      )
    ).toMatchObject(current)
  })

  it('flags a channel or bank other than section 5', () => {
    const terms = {
      channel: 'BANK_TRANSFER',
      bank: 'LDB',
      plan_months: 1,
    } as const
    expect(
      differsFromTerms(terms, { channel: 'BANK_TRANSFER', bank: 'LDB' })
    ).toBe(false)
    expect(
      differsFromTerms(terms, { channel: 'BANK_TRANSFER', bank: 'BCEL' })
    ).toBe(true)
    expect(differsFromTerms(terms, { channel: 'CASH', bank: 'LDB' })).toBe(true)
    expect(
      differsFromTerms(
        { channel: null, bank: null, plan_months: null },
        current
      )
    ).toBe(false)
  })
})
