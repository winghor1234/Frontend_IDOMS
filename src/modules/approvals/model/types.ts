import {
  oneOf,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
export type StepRole = 'PROPOSER' | 'REVIEWER' | 'APPROVER'

export type Department = 'TRACKING' | 'INSPECTION' | 'FINANCE'

export type RequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'RETURNED'
  | 'CANCELLED'

export type StageKind = 'REVIEW' | 'APPROVE' | 'ACKNOWLEDGE'

export interface ApprovalStep {
  step_no: number
  role: StepRole
  /** Built-in chain only; null on workflow steps. */
  department: Department | null
  /** Workflow steps: the stage name and kind (null on the built-in chain). */
  name: string | null
  kind: StageKind | null
  decision: RequestStatus | null
  actor_id: string | null
  actor_name: string | null
  comment: string | null
  decided_at: string | null
  due_at: string | null
  /** Days the step has once open (null = no deadline). */
  sla_days: number | null
  /** Who may decide a workflow step; empty = decided by permission (built-in chain). */
  assignee_ids: string[]
  assignee_names: string[]
  allow_return: boolean
  require_comment: boolean
}

export interface ApprovalRequest {
  id: string
  type: string
  entity_type: string
  entity_id: string
  status: RequestStatus
  current_step: number
  submitted_by: string | null
  submitted_by_name: string | null
  submitted_at: string
  completed_at: string | null
  workflow_id: string | null
  title: string | null
  ref: string | null
  /** The record: its number, company, kind (e.g. obligation type) and the amount at stake. */
  code: string | null
  company: string | null
  subject: string | null
  amount: string | null
  steps: ApprovalStep[]
}

export interface ApprovalListParams {
  status?: RequestStatus
  type?: string
  limit?: number
  offset?: number
}

export interface ApprovalComment {
  id: string
  author: { id: string; name: string } | null
  body: string
  created_at: string
}

/** GET /approvals/:id */
export interface ApprovalDetail {
  request: ApprovalRequest
  obligation: {
    id: string
    code: string
    status: string
    type_name: string
    company: string
    tin: string
    project: { id: string; code: string; name: string }
    amount: string
    balance: string
    paid_total: string
    due_date: string
    period_start: string
    period_end: string
  } | null
  /** PROJECT_REGISTER requests: the business being registered. */
  project: {
    id: string
    code: string
    name: string
    status: string
    sector: string
    company: string
    tin: string
    place: string
    license_expiry: string | null
    frequency: string | null
    amount: string | null
  } | null
  objection: {
    type: 'OBJECTION' | 'REDUCTION' | 'WAIVER' | 'EXTENSION'
    reason: string
    requested_amount: string | null
    new_due_date: string | null
    status: RequestStatus
  } | null
  note: string | null
  comments: ApprovalComment[]
}

/** GET /approvals/preview — who a new request goes to first, and in how many days. */
export interface ApprovalPreview {
  type: string
  step_name: string | null
  role: StepRole
  department: Department | null
  sla_days: number | null
  approvers: string[]
}

export type DecisionResult = 'APPROVED' | 'RETURNED' | 'REJECTED'

/** One row of GET /approvals/history. */
export interface DecisionRow {
  request_id: string
  type: string
  entity_id: string
  code: string | null
  company: string | null
  subject: string | null
  step_no: number
  step_name: string | null
  role: StepRole
  kind: StageKind | null
  decision: DecisionResult
  actor: { id: string; name: string } | null
  comment: string | null
  decided_at: string
  due_at: string | null
  late: boolean
}

/** Request types that reach the queue (no self sign-up, so no user requests). */
export const QUEUE_TYPES = [
  'PROJECT_REGISTER',
  'OBLIGATION_ISSUE',
  'ESCALATION',
  'OBJECTION',
] as const
export type QueueType = (typeof QUEUE_TYPES)[number]

export type SlaBucket = 'late' | 'today' | 'ok'

export interface QueueSearch {
  tab?: QueueType
  q?: string
  sla?: SlaBucket
}

export interface HistorySearch {
  q?: string
  type?: QueueType
  result?: DecisionResult
  /** YYYY-MM */
  month?: string
  page?: number
}

export function parseQueueSearch(raw: Record<string, unknown>): QueueSearch {
  return {
    tab: oneOf(QUEUE_TYPES, raw.tab),
    q: searchText(raw.q),
    sla: oneOf(['late', 'today', 'ok'] as const, raw.sla),
  }
}

export function parseHistorySearch(
  raw: Record<string, unknown>
): HistorySearch {
  return {
    q: searchText(raw.q),
    type: oneOf(QUEUE_TYPES, raw.type),
    result: oneOf(['APPROVED', 'RETURNED', 'REJECTED'] as const, raw.result),
    month:
      typeof raw.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw.month)
        ? raw.month
        : undefined,
    page: searchPage(raw.page),
  }
}
