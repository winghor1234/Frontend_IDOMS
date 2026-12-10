import type {
  Department,
  StageKind,
  StepRole,
} from '@/modules/approvals/model/types'

/** Request types whose chain can be configured (no self sign-up, so no user requests). */
export const WORKFLOW_TYPES = [
  'PROJECT_REGISTER',
  'OBLIGATION_ISSUE',
  'ESCALATION',
  'OBJECTION',
] as const
export type WorkflowType = (typeof WORKFLOW_TYPES)[number]

export const STAGE_KINDS: readonly StageKind[] = [
  'REVIEW',
  'APPROVE',
  'ACKNOWLEDGE',
]
export const MAX_STAGES = 10
export const MAX_SLA_DAYS = 30

export interface Ref {
  id: string
  name: string
}

export interface StageView {
  position: number
  name: string
  kind: StageKind
  role: Ref | null
  sla_days: number
  allow_return: boolean
  require_comment: boolean
  assignees: Array<Ref & { active: boolean }>
}

export interface WorkflowVersion {
  id: string
  version: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  published_at: string | null
  published_by: Ref | null
  updated_at: string
  updated_by: Ref | null
  stages: StageView[]
}

export interface WorkflowOverview {
  type: WorkflowType
  published: WorkflowVersion | null
  draft: WorkflowVersion | null
  builtin: Array<{ step_no: number; role: StepRole; department: Department }>
  pending_requests: number
}

export interface WorkflowOptions {
  roles: Ref[]
  people: Array<Ref & { role_id: string | null }>
}

/** One stage being edited. `key` keeps React rows stable while stages move. */
export interface StageDraft {
  key: string
  name: string
  kind: StageKind
  role_id: string | null
  sla_days: number
  allow_return: boolean
  require_comment: boolean
  assignee_ids: string[]
}

export type StagePayload = Omit<StageDraft, 'key'>

export type StageProblem = 'no_name' | 'bad_days' | 'unassigned' | 'same_person'

export interface WorkflowSearch {
  type?: WorkflowType
}

export function parseWorkflowSearch(
  raw: Record<string, unknown>
): WorkflowSearch {
  const type = WORKFLOW_TYPES.find((t) => t === raw.type)
  return type && type !== 'OBLIGATION_ISSUE' ? { type } : {}
}
