import { describe, expect, it } from 'vitest'
import {
  canSaveDraft,
  currentCycle,
  cycleAmount,
  defaultType,
  formProblems,
  type OblFormValues,
} from '../form.rules'
import type { ObligationType } from '../types'

describe('currentCycle', () => {
  it('month, quarter and year with the due day of the month after', () => {
    expect(currentCycle('2026-12-10', 'MONTHLY', 15)).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      due: '2027-01-15',
    })
    expect(currentCycle('2026-11-03', 'QUARTERLY', 10)).toEqual({
      start: '2026-10-01',
      end: '2026-12-31',
      due: '2027-01-10',
    })
    expect(currentCycle('2026-05-20', 'YEARLY', 31)).toEqual({
      start: '2026-01-01',
      end: '2026-12-31',
      due: '2027-01-31',
    })
  })
  it('clamps the due day to the due month', () => {
    expect(currentCycle('2026-01-10', 'MONTHLY', 31).due).toBe('2026-02-28')
  })
})

describe('defaults', () => {
  const types: ObligationType[] = [
    {
      id: '1',
      code: 'M',
      name: 'm',
      frequency: 'MONTHLY',
      default_due_day: 15,
    },
    {
      id: '2',
      code: 'Q',
      name: 'q',
      frequency: 'QUARTERLY',
      default_due_day: 10,
    },
  ]
  it('picks the type of the business frequency, else the first', () => {
    expect(defaultType(types, 'QUARTERLY')?.id).toBe('2')
    expect(defaultType(types, 'YEARLY')?.id).toBe('1')
    expect(defaultType([], 'MONTHLY')).toBeUndefined()
  })
  it('a cycle owes the monthly amount once per month', () => {
    expect(cycleAmount('1000', 'QUARTERLY')).toBe(3000)
  })
})

describe('formProblems', () => {
  const ok: OblFormValues = {
    project_id: '1',
    obligation_type_id: '2',
    amount: '5000',
    due_date: '2026-12-20',
    note: '',
  }
  it('nothing missing', () => {
    expect(formProblems(ok, 1, '2026-12-10')).toEqual([])
  })
  it('lists every gap in form order', () => {
    expect(
      formProblems(
        { ...ok, project_id: '', amount: '0', due_date: '2026-12-10' },
        0,
        '2026-12-10'
      )
    ).toEqual(['project', 'amount', 'due', 'evidence'])
  })
  it('a draft needs only its business', () => {
    expect(canSaveDraft({ ...ok, amount: '' })).toBe(true)
    expect(canSaveDraft({ ...ok, project_id: '' })).toBe(false)
  })
})
