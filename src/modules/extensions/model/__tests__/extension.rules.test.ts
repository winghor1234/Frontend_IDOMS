import { describe, expect, it } from 'vitest'
import {
  daysBetween,
  formProblems,
  installmentPlan,
  isDraftable,
} from '../extension.rules'

describe('installmentPlan', () => {
  it('splits monthly back from the new due date; the last part takes the rest', () => {
    expect(installmentPlan(28_000_000, 3, '2027-03-10')).toEqual([
      { no: 1, due: '2027-01-10', amount: 9_333_333 },
      { no: 2, due: '2027-02-10', amount: 9_333_333 },
      { no: 3, due: '2027-03-10', amount: 9_333_334 },
    ])
  })
  it('has no plan for one part or no date', () => {
    expect(installmentPlan(100, 1, '2027-03-10')).toEqual([])
    expect(installmentPlan(100, 3, '')).toEqual([])
  })
})

describe('formProblems', () => {
  const ok = { obligationId: '1', newDue: '2027-01-05', reason: 'x', files: 1 }
  it('accepts a complete request', () => {
    expect(formProblems(ok, '2026-12-05')).toEqual([])
  })
  it('needs the new date after the current one', () => {
    expect(formProblems({ ...ok, newDue: '2026-12-05' }, '2026-12-05')).toEqual(
      ['newDue']
    )
  })
  it('lets a draft go without the letter', () => {
    const p = formProblems({ ...ok, files: 0 }, '2026-12-05')
    expect(p).toEqual(['letter'])
    expect(isDraftable(p)).toBe(true)
    expect(isDraftable(formProblems({ ...ok, reason: ' ' }, undefined))).toBe(
      false
    )
  })
})

describe('daysBetween', () => {
  it('counts whole days', () => {
    expect(daysBetween('2026-12-10', '2027-03-10')).toBe(90)
    expect(daysBetween(null, '2027-03-10')).toBeNull()
  })
})
