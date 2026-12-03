export type StepRole = 'PROPOSER' | 'REVIEWER' | 'APPROVER'

export type Department = 'TRACKING' | 'INSPECTION' | 'FINANCE'

export type RequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'RETURNED'
  | 'CANCELLED'

export interface ApprovalStep {
  step_no: number
  role: StepRole
  department: Department
  decision: RequestStatus | null
  actor_id: string | null
  comment: string | null
  decided_at: string | null
}

export interface ApprovalRequest {
  id: string
  type: string
  entity_type: string
  entity_id: string
  status: RequestStatus
  current_step: number
  submitted_by: string | null
  submitted_at: string
  completed_at: string | null
  title: string | null
  ref: string | null
  steps: ApprovalStep[]
}

export interface ApprovalListParams {
  status?: RequestStatus
  type?: string
  limit?: number
  offset?: number
}
