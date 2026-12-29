import { oneOf, searchText } from '@/modules/common/model/search-params'

export const TASK_KINDS = [
  'APPROVAL',
  'COLLECT',
  'FIX_OBLIGATION',
  'FIX_PROJECT',
  'VERIFY_PAYMENT',
  'RESUBMIT_PAYMENT',
  'CERTIFICATE',
  'AUDIT',
  'COMPLAINT',
  'FAILED_MESSAGES',
] as const
export type TaskKind = (typeof TASK_KINDS)[number]

export const TASK_BUCKETS = ['over', 'today', 'week', 'later'] as const
export type TaskBucket = (typeof TASK_BUCKETS)[number]
/** The tabs of "ວຽກຂອງຂ້ອຍ" ("later" only shows under "all"). */
export const BUCKET_TABS = ['all', 'over', 'today', 'week'] as const
export type BucketTab = (typeof BUCKET_TABS)[number]

export type ComplaintStep =
  | 'receive'
  | 'review'
  | 'assign'
  | 'start'
  | 'investigate'
  | 'close'

export interface Money {
  count: number
  amount: string
}

export interface UpcomingDue {
  id: string
  code: string
  business: string
  due_date: string
  balance: string
  days: number
}

export interface ObligationFigures {
  owed: Money
  unsent: string
  overdue: Money & { max_days: number }
  due_soon: Money & { first_due: string | null }
  returned: { count: number; first_code: string | null }
  stages: Money[]
  upcoming: UpcomingDue[]
}

export interface ApprovalFigures {
  pending: number
  late: number
  mine: number
  mine_late: number
  mine_types: number
  extensions: { count: number; first_code: string | null }
}

export interface PaymentFigures {
  waiting: Money
  received_month: Money
  months: { month: string; received: string; pending: string }[]
}

export type Verdict = 'WAIT' | 'OK' | 'PARTIAL' | 'NON'

export interface AuditFigures {
  open_findings: number
  late_findings: number
  waiting: { count: number; names: string[] }
  compliance: Record<Verdict, number>
  non_names: string[]
  businesses: number
}

export interface ComplaintFigures {
  new: number
  investigating: number
  late: number
  open: number
  done: number
  avg_days: number | null
  linked: { count: number; first: { id: string; code: string } | null }
}

export interface DashboardSummary {
  branch: string | null
  businesses: number | null
  /** Registrations sent back for fixing. */
  returned_projects: { count: number; first_code: string | null } | null
  obligations: ObligationFigures | null
  approvals: ApprovalFigures | null
  payments: PaymentFigures | null
  audits: AuditFigures | null
  complaints: ComplaintFigures | null
  messages: { failed: number } | null
}

export interface DashboardTask {
  key: string
  kind: TaskKind
  ref_id: string
  code: string | null
  label: string | null
  detail: string | null
  step: ComplaintStep | null
  amount: string | null
  count: number | null
  start: string
  due: string
  bucket: TaskBucket
  used: number
  total: number
  late_days: number
  claimable: boolean
}

export interface DashboardTasks {
  items: DashboardTask[]
  counts: Record<TaskBucket | 'all', number>
}

/** Pipeline stages 0–5 (the obligation list's `?stage`). */
export const STAGES = [0, 1, 2, 3, 4, 5] as const
export type Stage = (typeof STAGES)[number]

export interface OverviewSearch {
  /** The pipeline stage opened under the bar. */
  stage?: Stage
}

export function parseOverviewSearch(
  raw: Record<string, unknown>
): OverviewSearch {
  return { stage: oneOf(STAGES, Number(raw.stage)) }
}

export interface TasksSearch {
  bucket?: BucketTab
  q?: string
}

export function parseTasksSearch(raw: Record<string, unknown>): TasksSearch {
  return { bucket: oneOf(BUCKET_TABS, raw.bucket), q: searchText(raw.q) }
}
