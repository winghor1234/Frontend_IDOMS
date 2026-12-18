import { describe, expect, it } from 'vitest'
import {
  assessProblem,
  auditFormProblems,
  byCategory,
  criterionProblems,
  daysLeft,
  liveResult,
  markChange,
  mixOf,
  thresholdsValid,
  verdictOf,
  weightAfterSave,
} from '../audit.rules'

const T = { ok_min: 80, partial_min: 60 }
const item = (
  code: string,
  weight: number,
  result: 'PASS' | 'PARTIAL' | 'FAIL' | null,
  extra: { is_mandatory?: boolean; note?: string | null } = {}
) => ({
  code,
  weight,
  result,
  is_mandatory: extra.is_mandatory ?? false,
  note: extra.note ?? null,
})

describe('audit rules', () => {
  it('maps a score to a verdict', () => {
    expect(verdictOf(80, T)).toBe('OK')
    expect(verdictOf(79, T)).toBe('PARTIAL')
    expect(verdictOf(59, T)).toBe('NON')
  })

  it('scores marked items only and waits until all are marked', () => {
    const r = liveResult([item('C-01', 20, 'PASS'), item('C-02', 20, null)], T)
    expect(r.score).toBe(100)
    expect(r.tab).toBe('WAIT')
    expect(r.done).toBe(1)
  })

  it('caps OK at PARTIAL when a mandatory item fails', () => {
    const items = [
      ...Array.from({ length: 9 }, (_, n) => item(`C-0${n}`, 10, 'PASS')),
      item('C-10', 10, 'FAIL', { is_mandatory: true }),
    ]
    const r = liveResult(items, T)
    expect(r.score).toBe(90)
    expect(r.mustFail).toEqual(['C-10'])
    expect(r.tab).toBe('PARTIAL')
  })

  it('asks for every mark, then for notes on partial / fail', () => {
    expect(assessProblem([item('C-01', 10, null)])).toEqual({
      kind: 'open',
      n: 1,
    })
    expect(
      assessProblem([item('C-01', 10, 'FAIL'), item('C-02', 10, 'PASS')])
    ).toEqual({ kind: 'notes', codes: 'C-01' })
    expect(
      assessProblem([item('C-01', 10, 'PARTIAL', { note: 'late report' })])
    ).toBeNull()
  })

  it('groups by category in order and drops empty groups', () => {
    const g = byCategory([
      { category: 'REPORTING' as const },
      { category: 'LICENSE' as const },
    ])
    expect(g.map((x) => x.category)).toEqual(['LICENSE', 'REPORTING'])
  })

  it('compares marks and counts days', () => {
    expect(markChange('PARTIAL', 'PASS')).toBe('up')
    expect(markChange('PASS', 'FAIL')).toBe('down')
    expect(markChange(null, null)).toBeNull()
    expect(daysLeft('2026-12-20', '2026-12-18')).toBe(2)
    expect(daysLeft('2026-12-17', '2026-12-18')).toBe(-1)
  })

  it('validates thresholds and forms', () => {
    expect(thresholdsValid(T)).toBe(true)
    expect(thresholdsValid({ ok_min: 60, partial_min: 60 })).toBe(false)
    const form = {
      project_id: '1',
      type: 'ANNUAL',
      visit_date: '2026-12-01',
      lead_id: '2',
      categories: [],
    }
    expect(auditFormProblems(form, '2026-12-18', false)).toEqual([
      'pastDate',
      'scope',
    ])
    expect(auditFormProblems(form, '2026-12-18', true)).toEqual(['scope'])
    expect(
      criterionProblems({
        name: ' ',
        category: 'LICENSE',
        weight: '41',
        pass_if: 'x',
      })
    ).toEqual(['name', 'weight'])
  })

  it('totals weights after save and mixes verdicts', () => {
    expect(weightAfterSave(100, { weight: 10, is_active: true }, 15)).toBe(105)
    expect(weightAfterSave(100, undefined, 5)).toBe(105)
    expect(
      mixOf({ OK: 1, PARTIAL: 1, NON: 0, WAIT: 2 }).map((m) => m.pct)
    ).toEqual([25, 25, 0, 50])
  })
})
