import { describe, expect, it } from 'vitest'
import {
  bulkApprovable,
  daysBetween,
  filterQueue,
  lateCount,
  recentMonths,
  slaOf,
  stepAfter,
  tabCounts,
} from '../queue.rules'
import type { ApprovalRequest, ApprovalStep } from '../types'

const today = new Date(2026, 11, 10, 15, 0)

function step(over: Partial<ApprovalStep> = {}): ApprovalStep {
  return {
    step_no: 2,
    role: 'REVIEWER',
    department: 'INSPECTION',
    name: null,
    kind: null,
    decision: null,
    actor_id: null,
    actor_name: null,
    comment: null,
    decided_at: null,
    due_at: null,
    sla_days: 3,
    assignee_ids: [],
    assignee_names: [],
    allow_return: true,
    require_comment: false,
    ...over,
  }
}

function req(
  id: string,
  due: Date | null,
  over: Partial<ApprovalRequest> = {}
): ApprovalRequest {
  return {
    id,
    type: 'OBLIGATION_ISSUE',
    entity_type: 'obligation',
    entity_id: id,
    status: 'PENDING',
    current_step: 2,
    submitted_by: '1',
    submitted_by_name: 'A',
    submitted_at: `2026-12-0${id}T00:00:00Z`,
    completed_at: null,
    workflow_id: null,
    title: `Co ${id}`,
    ref: null,
    code: `OB-${id}`,
    company: `Co ${id}`,
    subject: null,
    amount: '100',
    steps: [step({ due_at: due?.toISOString() ?? null })],
    ...over,
  }
}

describe('daysBetween', () => {
  it('ignores the time of day', () => {
    expect(daysBetween(today, new Date(2026, 11, 11, 1))).toBe(1)
    expect(daysBetween(today, new Date(2026, 11, 10, 23))).toBe(0)
    expect(daysBetween(today, new Date(2026, 11, 7))).toBe(-3)
  })
})

describe('slaOf', () => {
  it('is null without a deadline', () => {
    expect(slaOf(step(), today)).toBeNull()
    expect(slaOf(undefined, today)).toBeNull()
  })
  it('buckets late / today / ok and fills the bar', () => {
    const at = (d: number) =>
      slaOf(step({ due_at: new Date(2026, 11, 10 + d).toISOString() }), today)
    expect(at(-2)).toMatchObject({ left: -2, bucket: 'late', pct: 100 })
    expect(at(0)).toMatchObject({ left: 0, bucket: 'today', pct: 100 })
    expect(at(2)).toMatchObject({ left: 2, bucket: 'ok', pct: 33 })
    expect(at(3)).toMatchObject({ pct: 6 })
  })
})

describe('filterQueue', () => {
  const items = [
    req('1', new Date(2026, 11, 15)),
    req('2', new Date(2026, 11, 8), { type: 'ESCALATION' }),
    req('3', null),
    req('4', new Date(2026, 11, 10), { company: 'Nam Hung' }),
  ]
  it('sorts by time left, no deadline last', () => {
    expect(filterQueue(items, {}, today).map((r) => r.id)).toEqual([
      '2',
      '4',
      '1',
      '3',
    ])
  })
  it('filters by tab, search and SLA', () => {
    expect(
      filterQueue(items, { tab: 'ESCALATION' }, today).map((r) => r.id)
    ).toEqual(['2'])
    expect(filterQueue(items, { q: 'nam' }, today).map((r) => r.id)).toEqual([
      '4',
    ])
    expect(
      filterQueue(items, { sla: 'today' }, today).map((r) => r.id)
    ).toEqual(['4'])
  })
  it('counts tabs and late requests', () => {
    expect(tabCounts(items)).toEqual({
      all: 4,
      PROJECT_REGISTER: 0,
      OBLIGATION_ISSUE: 3,
      ESCALATION: 1,
      OBJECTION: 0,
    })
    expect(lateCount(items, today)).toBe(1)
  })
})

describe('bulkApprovable', () => {
  it('needs the right to decide and no required comment', () => {
    const r = req('1', null)
    expect(bulkApprovable(r, true)).toBe(true)
    expect(bulkApprovable(r, false)).toBe(false)
    expect(
      bulkApprovable({ ...r, steps: [step({ require_comment: true })] }, true)
    ).toBe(false)
  })
})

describe('stepAfter / recentMonths', () => {
  it('finds the next step', () => {
    const r = req('1', null, {
      steps: [step(), step({ step_no: 3, name: 'Head' })],
    })
    expect(stepAfter(r)?.name).toBe('Head')
    expect(stepAfter({ ...r, current_step: 3 })).toBeUndefined()
  })
  it('lists months newest first across a year end', () => {
    expect(recentMonths(new Date(2026, 0, 5), 3)).toEqual([
      '2026-01',
      '2025-12',
      '2025-11',
    ])
  })
})
