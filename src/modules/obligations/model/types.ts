import type { ApprovalRequest } from '@/modules/approvals/model/types'
import type { CertificateStatus } from '@/modules/certificates/model/types'
import type { SortOrder } from '@/modules/common/hooks/use-list-controls'
import type { ObligationPayment } from '@/modules/payments/model/types'
import type { Sector } from '@/modules/projects/model/types'

export const OBLIGATION_STATUSES = [
  'DRAFT',
  'REVIEW',
  'RETURNED',
  'NOTIFIED',
  'COLLECTING',
  'ESCALATED',
  'OBJECTION',
  'VERIFYING',
  'CLOSED',
  'CANCELLED',
] as const

export type ObligationStatus = (typeof OBLIGATION_STATUSES)[number]

/** The six pipeline stages of the prototype (`STAGES`), 0-based. */
export const STAGE_COUNT = 6

export const STAGES = [0, 1, 2, 3, 4, 5] as const

export type Stage = (typeof STAGES)[number]

export type Frequency = 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'ONE_TIME'

export interface ObligationListItem {
  id: string
  code: string
  status: ObligationStatus
  stage: Stage | null
  period_start: string
  period_end: string
  due_date: string
  overdue: boolean
  /** Whole kip as a decimal string. */
  amount: string
  balance: string
  paid_total: string
  type: { id: string; code: string; name: string; frequency: Frequency }
  project: {
    id: string
    code: string
    name: string
    sector: Sector
    province: string | null
  }
  company: { id: string; name: string; tin: string }
  /** The company's primary contact (registration section 3), if any. */
  contact: { name: string; phone: string | null } | null
  /** ບັນທຶກການຕິດຕາມ: how many, and the latest. */
  follow_up: { count: number; last: FollowUpView | null }
  /** Created by the automatic cycles, not by hand. */
  auto: boolean
  updated_at: string
}

export interface ObligationHistoryEntry {
  id: string
  from_status: ObligationStatus | null
  to_status: ObligationStatus
  action: string
  note: string | null
  actor: { id: string; name: string } | null
  created_at: string
}

export interface ObligationDetail extends ObligationListItem {
  currency_code: string
  waived_total: string
  note: string | null
  editable: boolean
  cancelled_reason: string | null
  approved_at: string | null
  notified_at: string | null
  closed_at: string | null
  created_by: string | null
  created_at: string
  history: ObligationHistoryEntry[]
  payments: ObligationPayment[]
  /** ຄຳຄັດຄ້ານ / ຂໍຜ່ອນຜັນ, newest first. */
  objections: Objection[]
  /** The valid (not revoked) certificate, once issued. */
  certificate: {
    id: string
    code: string
    status: CertificateStatus
  } | null
  approval: ApprovalRequest | null
  approval_history: ApprovalRequest[]
  /** ຫຼັກຖານປະກອບ — needed before the draft can be submitted. */
  documents: ObligationDocument[]
  /** ການຕິດຕາມ (contacts with the company), newest first. */
  follow_ups: FollowUpView[]
}

export interface ObligationDocument {
  id: string
  kind: string
  title: string | null
  file_id: string
  filename: string | null
  content_type: string | null
  size_bytes: number | null
  created_at: string
}

/** What the objection dialog files; time requests (ຂໍເລື່ອນ / ຜ່ອນຜັນ) live in `/extensions`. */
export const OBJECTION_TYPES = ['OBJECTION', 'WAIVER', 'REDUCTION'] as const

export type ObjectionType = (typeof OBJECTION_TYPES)[number]
/** Every request kind stored as an objection (must match backend `ObjectionType`). */
export type RequestType =
  | ObjectionType
  | 'EXTENSION'
  | 'INSTALLMENT'
  | 'DEFERRAL'

export interface Objection {
  id: string
  type: RequestType
  reason: string
  requested_amount: string | null
  approved_amount: string | null
  new_due_date: string | null
  status:
    | 'DRAFT'
    | 'PENDING'
    | 'APPROVED'
    | 'RETURNED'
    | 'REJECTED'
    | 'CANCELLED'
  decision_note: string | null
  decided_at: string | null
  created_by: string | null
  created_at: string
}

export interface ObjectionPayload {
  type: ObjectionType
  reason: string
  requested_amount?: number
  new_due_date?: string
}

export interface ObligationType {
  id: string
  code: string
  name: string
  frequency: Frequency
  default_due_day: number
}

/** The list's filters — shared by the list, its summary and the export. */
export interface ObligationFilters {
  q?: string
  province?: string
  sector?: Sector
  obligation_type_id?: string
  /** Due date range (YYYY-MM-DD), inclusive. */
  due_from?: string
  due_to?: string
  stage?: Stage
  status?: ObligationStatus
  project_id?: string
  /** Only open obligations past their due date. */
  overdue?: boolean
  /** Only the chase list: notified, collecting, escalated (backend `TRACKED`). */
  track?: boolean
}

export interface ObligationListParams extends ObligationFilters {
  sort?: ObligationSortField
  order?: SortOrder
  limit?: number
  offset?: number
}

/** Must match backend `OBLIGATION_SORT_FIELDS`. */
export const OBLIGATION_SORT_FIELDS = [
  'due_date',
  'amount',
  'balance',
  'code',
  'company_name',
  'created_at',
] as const
export type ObligationSortField = (typeof OBLIGATION_SORT_FIELDS)[number]

export interface ObligationStats {
  by_status: Partial<Record<ObligationStatus, number>>
  /** Count per stage 0–5. */
  by_stage: number[]
  open: { count: number; amount: string }
  overdue: { count: number; amount: string }
}

/** GET /obligations/summary — the figures of the list page for the current filters. */
export interface ObligationSummary {
  /** Count per stage 0–5 (the tabs ignore the stage filter). */
  by_stage: number[]
  count: number
  amount: string
  /** What every open obligation still owes. */
  outstanding: string
}

/** "ສ້າງພັນທະ" — omitted fields get the type's defaults. */
export interface CreateObligationPayload {
  cycle_start?: CycleStartPayload
  project_id: string
  obligation_type_id?: string
  amount?: number
  due_date?: string
  note?: string
  /** Evidence uploaded first (`POST /files`). */
  file_ids?: string[]
}

export interface UpdateObligationPayload {
  cycle_start?: CycleStartPayload
  obligation_type_id?: string
  amount?: number
  period_start?: string
  period_end?: string
  due_date?: string
  note?: string | null
}

/** Channels offered by "ບັນທຶກການຕິດຕາມ" — must match backend `FOLLOW_UP_TYPES`. */
export const FOLLOW_UP_TYPES = [
  'PHONE_CALL',
  'SMS',
  'EMAIL',
  'SITE_VISIT',
  'LETTER',
] as const

export type FollowUpType = (typeof FOLLOW_UP_TYPES)[number]

/** One contact with the company while it owes money. */
export interface FollowUpView {
  id: string
  /** A `FollowUpType`, or an older channel (NOTICE, MEETING, OTHER). */
  type: string
  result: string | null
  next_follow_up: string | null
  contacted_at: string
  actor: { id: string; name: string } | null
}

export interface FollowUpPayload {
  type: FollowUpType
  result: string
  next_follow_up?: string
}

/** GET /obligations/default-terms — what "ສ້າງພັນທະ" proposes for a business. */
/** ວັນເລີ່ມນັບງວດ of a business's first obligation: the head's approval day, or a chosen day. */
export type CycleMode = 'APPROVAL' | 'CUSTOM'
export interface CycleStartPayload {
  mode: CycleMode
  /** CUSTOM only (YYYY-MM-DD). */
  date?: string
}

export interface DefaultTerms {
  /** Offered only for the business's first obligation (null = already fixed, or calendar cycles). */
  cycle_start: {
    mode: CycleMode
    date: string
    /** The business licence start — a chosen day may not be before it. */
    min_date: string | null
    before_licence: boolean
  } | null
  /** Cycles counted from a start day: each ends the day the next begins, which is its due date. */
  anchored: boolean
  /** Automatic cycles stop here (business licence expiry / project end). */
  stop_date: string | null
  obligation_type_id: string
  period_start: string
  period_end: string
  due_date: string
  /** Whole kip as a decimal string ("0" when the business has no amount in section 5). */
  amount: string
  /** The department period that set the due date; null = the business's own schedule. */
  period: { id: string; code: string; name: string } | null
}
