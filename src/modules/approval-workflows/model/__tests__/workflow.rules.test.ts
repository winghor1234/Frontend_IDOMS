import { describe, expect, it } from 'vitest'
import {
  initialOf,
  moveStage,
  newStage,
  peopleFor,
  sameStages,
  stageProblems,
  startingStages,
  toPayload,
  totalDays,
  versionState,
  withKind,
} from '../workflow.rules'
import type { WorkflowOverview, WorkflowVersion } from '../workflow.types'

const stage = (over: Partial<ReturnType<typeof newStage>> = {}) => ({
  ...newStage('ກວດ'),
  assignee_ids: ['1'],
  ...over,
})

const version = (n: number): WorkflowVersion => ({
  id: String(n),
  version: n,
  status: 'PUBLISHED',
  published_at: null,
  published_by: null,
  updated_at: '2026-12-10T00:00:00Z',
  updated_by: null,
  stages: [
    {
      position: 1,
      name: 'ກວດຍອດ',
      kind: 'REVIEW',
      role: { id: '4', name: 'ຝ່າຍກວດກາ' },
      sla_days: 2,
      allow_return: true,
      require_comment: false,
      assignees: [
        { id: '22', name: 'A', active: true },
        { id: '23', name: 'B', active: false },
      ],
    },
  ],
})

const overview = (over: Partial<WorkflowOverview> = {}): WorkflowOverview => ({
  type: 'OBLIGATION_ISSUE',
  published: null,
  draft: null,
  builtin: [
    { step_no: 2, role: 'REVIEWER', department: 'INSPECTION' },
    { step_no: 3, role: 'APPROVER', department: 'INSPECTION' },
  ],
  pending_requests: 0,
  ...over,
})

describe('startingStages', () => {
  it('starts from the built-in chain with nobody assigned', () => {
    const s = startingStages(overview(), (r) => r)
    expect(s.map((x) => [x.name, x.kind, x.assignee_ids.length])).toEqual([
      ['REVIEWER', 'REVIEW', 0],
      ['APPROVER', 'APPROVE', 0],
    ])
  })

  it('prefers the draft over the published version and drops people who left', () => {
    const s = startingStages(
      overview({
        published: version(1),
        draft: { ...version(2), status: 'DRAFT' },
      }),
      (r) => r
    )
    expect(s).toHaveLength(1)
    expect(s[0]?.role_id).toBe('4')
    expect(s[0]?.assignee_ids).toEqual(['22'])
  })
})

describe('stage editing helpers', () => {
  it('an acknowledgement can never be sent back', () => {
    expect(withKind(stage(), 'ACKNOWLEDGE').allow_return).toBe(false)
    expect(
      withKind(stage({ allow_return: false }), 'REVIEW').allow_return
    ).toBe(false)
  })

  it('moves a stage within bounds', () => {
    expect(moveStage(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveStage(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })

  it('compares stage lists without their local keys and trims names', () => {
    const a = [stage({ name: ' ກວດ ' })]
    const b = [stage({ name: 'ກວດ' })]
    expect(sameStages(a, b)).toBe(true)
    expect(toPayload(a)[0]).not.toHaveProperty('key')
    expect(totalDays([stage({ sla_days: 2 }), stage({ sla_days: 5 })])).toBe(7)
  })

  it('offers the people of the stage role, plus anyone already picked', () => {
    const people = [
      { id: '1', name: 'A', role_id: '4' },
      { id: '2', name: 'B', role_id: '5' },
      { id: '3', name: 'C', role_id: '5' },
    ]
    expect(peopleFor(people, { role_id: null, assignee_ids: [] })).toHaveLength(
      3
    )
    expect(
      peopleFor(people, { role_id: '5', assignee_ids: ['1'] }).map((p) => p.id)
    ).toEqual(['1', '2', '3'])
    expect(
      peopleFor(people, { role_id: '4', assignee_ids: [] }).map((p) => p.id)
    ).toEqual(['1'])
  })

  it('skips Lao leading vowels for the avatar letter', () => {
    expect(initialOf('ເພັດ')).toBe('ພ')
    expect(initialOf('ສົມໃຈ')).toBe('ສ')
  })
})

describe('stageProblems (mirrors the backend publish check)', () => {
  it('lists every stage that needs work', () => {
    expect(
      stageProblems([
        stage({ name: '' }),
        stage({ sla_days: 0, assignee_ids: [] }),
      ])
    ).toEqual([
      { index: 0, problem: 'no_name' },
      { index: 1, problem: 'bad_days' },
      { index: 1, problem: 'unassigned' },
    ])
  })

  it('refuses two stages whose only decider is the same person', () => {
    expect(stageProblems([stage(), stage()])).toEqual([
      { index: 1, problem: 'same_person' },
    ])
    expect(
      stageProblems([stage(), stage({ assignee_ids: ['1', '2'] })])
    ).toEqual([])
  })
})

describe('versionState', () => {
  it('built-in, published, then draft (saved or unsaved edits)', () => {
    expect(versionState(overview(), false)).toEqual({ kind: 'builtin' })
    expect(versionState(overview(), true)).toEqual({
      kind: 'draft',
      next: 1,
      current: null,
    })
    expect(versionState(overview({ published: version(3) }), false)).toEqual({
      kind: 'published',
      version: 3,
    })
    expect(
      versionState(
        overview({ published: version(3), draft: version(4) }),
        false
      )
    ).toEqual({ kind: 'draft', next: 4, current: 3 })
  })
})
