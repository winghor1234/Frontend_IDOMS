import { describe, expect, it } from 'vitest'
import {
  calendarEvents,
  deadlines,
  monthGrid,
  planCycles,
  planProblems,
  shiftMonth,
  timeLeft,
} from './period.rules'

describe('planCycles', () => {
  const f = { fiscal_year: 2027, due_day: 31, annual_deadline: '2028-01-31' }
  it('monthly: 12 cycles, due in their own month, clamped', () => {
    const c = planCycles({ ...f, frequency: 'MONTHLY' })
    expect(c).toHaveLength(12)
    expect(c[1]).toEqual({
      month: 1,
      start: '2027-02-01',
      end: '2027-02-28',
      due: '2027-02-28',
    })
  })
  it('quarterly: due in the last month of the quarter', () => {
    const c = planCycles({ ...f, frequency: 'QUARTERLY', due_day: 20 })
    expect(c.map((x) => x.due)).toEqual([
      '2027-03-20',
      '2027-06-20',
      '2027-09-20',
      '2027-12-20',
    ])
  })
  it('yearly: due on the annual deadline', () => {
    expect(planCycles({ ...f, frequency: 'YEARLY' })[0]?.due).toBe('2028-01-31')
  })
})

describe('planProblems', () => {
  it('lists what is missing, in form order', () => {
    expect(
      planProblems({
        name: ' ',
        fiscal_year: 2027,
        frequency: 'MONTHLY',
        due_day: 20,
        grace_days: '0',
        annual_deadline: '2026-12-31',
        sectors: [],
        advance_days: [],
      })
    ).toEqual(['name', 'annual', 'sectors'])
  })
})

describe('timeLeft', () => {
  it('done, late or days left', () => {
    expect(
      timeLeft({ status: 'closed', due_date: '2026-01-01' }, '2026-12-14').kind
    ).toBe('done')
    expect(
      timeLeft({ status: 'open', due_date: '2026-12-10' }, '2026-12-14')
    ).toMatchObject({ kind: 'late', days: 4 })
    expect(
      timeLeft({ status: 'open', due_date: '2026-12-20' }, '2026-12-14')
    ).toMatchObject({ kind: 'left', days: 6 })
  })
})

describe('deadlines', () => {
  const p = {
    period_start: '2026-12-01',
    period_end: '2026-12-31',
    due_date: '2026-12-20',
    left: 3,
    closed_at: null,
  }
  const plan = { advance_days: [7, 30, 15], grace_days: 5 }
  it('orders the points and marks done / now / next', () => {
    const d = deadlines(p, plan, '2026-12-10')
    expect(d.map((x) => `${x.key}${x.days ?? ''}:${x.state}`)).toEqual([
      'open:done',
      'remind30:done',
      'remind15:done',
      'remind7:now',
      'due:next',
      'grace:next',
      'close:next',
    ])
  })
  it('a passed due date with money owed is late', () => {
    expect(
      deadlines(p, plan, '2026-12-22').find((x) => x.key === 'due')?.state
    ).toBe('late')
  })
})

describe('calendar', () => {
  it('a Monday-first grid of whole weeks', () => {
    const g = monthGrid('2026-12')
    expect(g).toHaveLength(35)
    expect(g[0]).toEqual({ date: '2026-11-30', day: 30, inMonth: false })
    expect(g[1]?.date).toBe('2026-12-01')
  })
  it('shifts months across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  })
  it('makes events with tones, by date', () => {
    const e = calendarEvents(
      {
        periods: [
          {
            id: '1',
            code: 'PRD',
            name: 'ງວດທັນວາ 2026',
            frequency: 'MONTHLY',
            fiscal_year: 2026,
            period_start: '2026-12-01',
            period_end: '2026-12-31',
            due_date: '2026-12-20',
            status: 'open',
            closed_at: null,
            covered: 2,
            paid: 1,
            left: 1,
            expected: '0',
            received: '0',
          },
        ],
        obligations: [
          {
            id: '9',
            code: 'OB-1',
            company: 'ບໍລິສັດ ແສງດາວ',
            due_date: '2026-12-05',
            balance: '100',
            status: 'COLLECTING',
          },
        ],
      },
      '2026-12-14'
    )
    expect(e.map((x) => `${x.key}:${x.tone}`)).toEqual(['o9:late', 'p1:soon'])
  })
})
