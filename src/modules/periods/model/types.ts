import { oneOf, searchText } from '@/modules/common/model/search-params'
import type {
  ObjectionType,
  ObligationStatus,
} from '@/modules/obligations/model/types'
import type { Sector } from '@/modules/projects/model/types'

/** Cycles a plan can have — must match backend `PLAN_FREQUENCIES`. */
export const PLAN_FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'YEARLY'] as const
export type PlanFrequency = (typeof PLAN_FREQUENCIES)[number]

/** Must match backend `PERIOD_STATUSES`. */
export const PERIOD_STATUSES = ['open', 'overdue', 'draft', 'closed'] as const
export type PeriodStatus = (typeof PERIOD_STATUSES)[number]

export interface PlanView {
  id: string
  name: string
  fiscal_year: number
  frequency: PlanFrequency
  due_day: number
  grace_days: number
  annual_deadline: string
  sectors: Sector[]
  advance_days: number[]
  status: 'DRAFT' | 'ACTIVE'
  published_at: string | null
}

export interface PeriodListItem {
  id: string
  code: string
  name: string
  frequency: PlanFrequency
  fiscal_year: number
  period_start: string
  period_end: string
  due_date: string
  status: PeriodStatus
  closed_at: string | null
  covered: number
  paid: number
  left: number
  /** Whole kip as decimal strings. */
  expected: string
  received: string
}

export interface PeriodList {
  items: PeriodListItem[]
  counts: Record<PeriodStatus | 'all', number>
}

export interface PeriodObligation {
  id: string
  code: string
  status: ObligationStatus
  company: string
  project: string
  amount: string
  balance: string
  due_date: string
  revised_due: string | null
}

export interface PeriodRequest {
  id: string
  obligation_id: string
  obligation_code: string
  company: string
  type: ObjectionType
  status: 'PENDING' | 'APPROVED' | 'RETURNED' | 'REJECTED' | 'CANCELLED'
  new_due_date: string | null
}

export interface PeriodLogEntry {
  id: string
  action: string
  entity_type: string
  actor_name: string | null
  created_at: string
}

export interface PeriodDetail extends PeriodListItem {
  plan: PlanView
  obligations: PeriodObligation[]
  requests: PeriodRequest[]
  log: PeriodLogEntry[]
}

export interface CalendarObligation {
  id: string
  code: string
  company: string
  due_date: string
  balance: string
  status: string
}

export interface PeriodCalendar {
  periods: PeriodListItem[]
  obligations: CalendarObligation[]
}

export interface PlanPayload {
  name: string
  fiscal_year: number
  frequency: PlanFrequency
  due_day: number
  grace_days: number
  annual_deadline: string
  sectors: Sector[]
  advance_days: number[]
  publish: boolean
}

export interface PeriodListParams {
  status?: PeriodStatus
  q?: string
  year?: number
  frequency?: PlanFrequency
}

// ── URL search params ──

export type PeriodTab = PeriodStatus | 'all'

export interface PeriodListSearch {
  tab?: PeriodStatus
  q?: string
  year?: number
  cycle?: PlanFrequency
}

const searchYear = (v: unknown): number | undefined => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 2020 && n <= 2100 ? n : undefined
}

export function parsePeriodListSearch(
  raw: Record<string, unknown>
): PeriodListSearch {
  return {
    tab: oneOf(PERIOD_STATUSES, raw.tab),
    q: searchText(raw.q),
    year: searchYear(raw.year),
    cycle: oneOf(PLAN_FREQUENCIES, raw.cycle),
  }
}

/** `/periods/annual?year=` */
export function parseAnnualSearch(raw: Record<string, unknown>): {
  year?: number
} {
  return { year: searchYear(raw.year) }
}

/** `/periods/calendar?month=YYYY-MM&day=` */
export function parseCalendarSearch(raw: Record<string, unknown>): {
  month?: string
  day?: number
} {
  const month =
    typeof raw.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw.month)
      ? raw.month
      : undefined
  const day = Number(raw.day)
  return {
    month,
    day: Number.isInteger(day) && day >= 1 && day <= 31 ? day : undefined,
  }
}
