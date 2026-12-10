import { describe, expect, it } from 'vitest'
import { decideBlockFor } from '../../components/decision-box'
import type { ApprovalRequest, ApprovalStep } from '../types'

describe('decideBlockFor with workflow steps', () => {
  const step = (over: Partial<ApprovalStep>): ApprovalStep => ({
    step_no: 2,
    role: 'REVIEWER',
    department: null,
    name: 'ກວດ',
    kind: 'REVIEW',
    decision: null,
    actor_id: null,
    comment: null,
    decided_at: null,
    due_at: null,
    assignee_ids: ['22'],
    actor_name: null,
    sla_days: null,
    assignee_names: [],
    allow_return: true,
    require_comment: false,
    ...over,
  })
  const request: ApprovalRequest = {
    id: '1',
    type: 'OBLIGATION_ISSUE',
    entity_type: 'obligation',
    entity_id: '5',
    status: 'PENDING',
    current_step: 2,
    submitted_by: '21',
    submitted_by_name: null,
    code: null,
    company: null,
    subject: null,
    amount: null,
    submitted_at: '2026-12-10T00:00:00Z',
    completed_at: null,
    workflow_id: '7',
    title: null,
    ref: null,
    steps: [
      step({
        step_no: 1,
        role: 'PROPOSER',
        decision: 'APPROVED',
        actor_id: '21',
        assignee_ids: [],
      }),
      step({}),
    ],
  }

  it('lets an assignee decide without the role permission', () => {
    expect(decideBlockFor(request, '22', [])).toBeNull()
  })

  it('tells anyone else the step waits for its assignees', () => {
    expect(decideBlockFor(request, '30', ['obligations.review'])).toBe(
      'notAssigned'
    )
  })
})
