import {
  oneOf,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import type { Paginated } from '@/modules/common/model/types'

export const COMPLAINT_CATEGORIES = [
  'WATER',
  'AIR',
  'NOISE',
  'WASTE',
  'LAND',
  'OTHER',
] as const
export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number]

export const COMPLAINT_PRIORITIES = [
  'CRITICAL',
  'HIGH',
  'MEDIUM',
  'LOW',
] as const
export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[number]

export const COMPLAINT_CHANNELS = [
  'PHONE',
  'WALK_IN',
  'LETTER',
  'ONLINE',
] as const
export type ComplaintChannel = (typeof COMPLAINT_CHANNELS)[number]

export const COMPLAINT_STATUSES = [
  'NEW',
  'RECEIVED',
  'REVIEWING',
  'ASSIGNED',
  'INVESTIGATING',
  'RESOLVED',
  'REJECTED',
  'CLOSED',
] as const
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number]

export const COMPLAINT_ACTIVITIES = [
  'SITE_VISIT',
  'INTERVIEW',
  'SAMPLING',
  'CALL',
  'DOCUMENT_CHECK',
] as const
export type ComplaintActivity = (typeof COMPLAINT_ACTIVITIES)[number]

export const RESOLVE_OUTCOMES = [
  'SUBSTANTIATED',
  'PARTIAL',
  'UNSUBSTANTIATED',
] as const
export type ComplaintOutcome = (typeof RESOLVE_OUTCOMES)[number] | 'REJECTED'

export const LIST_TABS = ['open', 'unassigned', 'late', 'done'] as const
export type ListTab = (typeof LIST_TABS)[number]

export const DETAIL_TABS = ['info', 'inv', 'files', 'res', 'log'] as const
export type DetailTab = (typeof DETAIL_TABS)[number]

export const REPORT_PERIODS = ['month', 'quarter', 'year'] as const
export type ReportPeriod = (typeof REPORT_PERIODS)[number]

export interface Ref {
  id: string
  name: string
}

export interface ComplaintBusiness {
  project_id: string
  code: string
  name: string
  company: string
  tin: string
  province: string | null
}

export interface ComplaintListItem {
  id: string
  code: string
  title: string
  category: ComplaintCategory
  priority: ComplaintPriority
  channel: ComplaintChannel
  status: ComplaintStatus
  received_date: string
  due_date: string
  days_left: number | null
  late: boolean
  open: boolean
  officer: Ref | null
  business: ComplaintBusiness | null
}

export type ComplaintList = Paginated<ComplaintListItem> & {
  counts: Record<'all' | ListTab, number>
}

export interface ComplaintDetail extends ComplaintListItem {
  description: string
  request: string | null
  place: string | null
  incident_date: string | null
  complainant: {
    anonymous: boolean
    hidden: boolean
    name: string | null
    phone: string | null
    email: string | null
    previous: {
      id: string
      code: string
      received_date: string
      status: ComplaintStatus
    }[]
  }
  resolution: {
    outcome: ComplaintOutcome
    summary: string | null
    actions: string | null
    action_due: string | null
    decided_at: string
    decided_by: Ref | null
  } | null
  closed_at: string | null
  entries: {
    id: string
    activity: ComplaintActivity
    date: string
    note: string
    created_by: Ref | null
    created_at: string
  }[]
  files: {
    id: string
    file_id: string
    name: string | null
    size: number | null
    mime: string | null
    created_by: Ref | null
    created_at: string
  }[]
  history: {
    id: string
    action: string
    summary_key: string | null
    params: Record<string, unknown>
    actor: string | null
    at: string
  }[]
}

export interface OfficerLoad {
  officer: Ref
  open: number
}

export interface ComplaintSummary {
  counts: Record<ComplaintStatus, number>
  open: number
  unassigned: number
  late: number
  done: number
  avg_days: number | null
  urgent: ComplaintListItem[]
  categories: { category: ComplaintCategory; count: number }[]
  officers: OfficerLoad[]
  businesses: {
    business: ComplaintBusiness
    count: number
    categories: ComplaintCategory[]
  }[]
}

export interface ComplaintOptions {
  officers: OfficerLoad[]
  businesses: ComplaintBusiness[]
}

export interface Figures {
  received: number
  done: number
  on_time_pct: number | null
  avg_days: number | null
}

export interface ComplaintReport {
  period: ReportPeriod
  from: string
  to: string
  category: ComplaintCategory | null
  totals: Figures
  months: { month: string; received: number; done: number }[]
  outcomes: { outcome: ComplaintOutcome; count: number }[]
  rows: ({ category: ComplaintCategory } & Figures)[]
}

export interface ComplaintFilters {
  tab?: ListTab
  q?: string
  category?: ComplaintCategory
  priority?: ComplaintPriority
  status?: ComplaintStatus
  officer_id?: string
  project_id?: string
}
export type ComplaintListParams = ComplaintFilters & {
  limit: number
  offset: number
}

export interface ComplaintPayload {
  is_anonymous: boolean
  complainant_name: string | null
  complainant_phone: string | null
  complainant_email: string | null
  channel: ComplaintChannel
  title: string
  category: ComplaintCategory
  priority: ComplaintPriority
  incident_date: string | null
  description: string
  request: string | null
  place: string | null
  project_id: string | null
  file_ids: string[]
}

export interface ResolvePayload {
  outcome: (typeof RESOLVE_OUTCOMES)[number]
  summary: string
  actions: string
  action_due: string | null
  notify: boolean
}

export interface EntryPayload {
  activity: ComplaintActivity
  date: string
  note: string
}

// ─── search params ──────────────────────────────────────────────────────────

export interface ComplaintListSearch {
  tab?: ListTab
  q?: string
  category?: ComplaintCategory
  priority?: ComplaintPriority
  status?: ComplaintStatus
  officer?: string
  page?: number
}

export function parseComplaintListSearch(
  raw: Record<string, unknown>
): ComplaintListSearch {
  return {
    tab: oneOf(LIST_TABS, raw.tab),
    q: searchText(raw.q),
    category: oneOf(COMPLAINT_CATEGORIES, raw.category),
    priority: oneOf(COMPLAINT_PRIORITIES, raw.priority),
    status: oneOf(COMPLAINT_STATUSES, raw.status),
    officer: searchId(raw.officer),
    page: searchPage(raw.page),
  }
}

export interface ComplaintDetailSearch {
  tab?: DetailTab
  done?: 'created'
}

export function parseComplaintDetailSearch(
  raw: Record<string, unknown>
): ComplaintDetailSearch {
  return {
    tab: oneOf(DETAIL_TABS, raw.tab),
    done: oneOf(['created'] as const, raw.done),
  }
}

export interface ComplaintReportSearch {
  period?: ReportPeriod
  category?: ComplaintCategory
}

export function parseComplaintReportSearch(
  raw: Record<string, unknown>
): ComplaintReportSearch {
  return {
    period: oneOf(REPORT_PERIODS, raw.period),
    category: oneOf(COMPLAINT_CATEGORIES, raw.category),
  }
}
