import {
  oneOf,
  searchFlag,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import type { Paginated } from '@/modules/common/model/types'
import type { ComplaintStatus } from '@/modules/complaints/model/types'
import type { Sector } from '@/modules/projects/model/types'

export { SECTORS } from '@/modules/projects/model/types'

export const AUDIT_CATEGORIES = [
  'LICENSE',
  'PAYMENT',
  'ENVIRONMENT',
  'REPORTING',
] as const
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number]

export const AUDIT_TYPES = [
  'ANNUAL',
  'RANDOM',
  'FOLLOW_UP',
  'COMPLAINT',
] as const
export type AuditType = (typeof AUDIT_TYPES)[number]

export const AUDIT_MARKS = ['PASS', 'PARTIAL', 'FAIL'] as const
export type AuditMark = (typeof AUDIT_MARKS)[number]

/** WAIT = still open; the rest = the sent verdict. */
export const AUDIT_TABS = ['WAIT', 'OK', 'PARTIAL', 'NON'] as const
export type AuditTab = (typeof AUDIT_TABS)[number]
export type AuditVerdict = Exclude<AuditTab, 'WAIT'>

export const DETAIL_TABS = ['crit', 'find', 'evid', 'cmp', 'log'] as const
export type DetailTab = (typeof DETAIL_TABS)[number]

export interface Person {
  id: string
  name: string
}

export interface Thresholds {
  ok_min: number
  partial_min: number
}

export interface AuditBusiness {
  project_id: string
  code: string
  name: string
  company: string
  tin: string
  sector: Sector
  province: string | null
  district: string | null
}

export interface AuditListItem {
  id: string
  code: string
  type: AuditType
  year: number
  status: 'OPEN' | 'SUBMITTED'
  tab: AuditTab
  score: number | null
  verdict: AuditVerdict | null
  visit_date: string
  due_date: string | null
  lead: Person | null
  business: AuditBusiness
}

export type AuditList = Paginated<AuditListItem> & {
  counts: Record<'all' | AuditTab, number>
}

export interface AuditItem {
  id: string
  criterion_id: string
  code: string
  category: AuditCategory
  name: string
  weight: number
  is_mandatory: boolean
  pass_if: string
  partial_if: string | null
  evidence_hint: string | null
  result: AuditMark | null
  note: string | null
}

export interface Finding {
  id: string
  code: string
  audit_id: string
  item_id: string
  severity: 'HIGH' | 'MEDIUM'
  title: string
  action: string
  due_date: string
  owner: string | null
  status: 'OPEN' | 'RESOLVED'
  resolved_at: string | null
  resolved_by: Person | null
}

export interface Evidence {
  id: string
  file_id: string
  item_id: string | null
  item_code: string | null
  name: string | null
  size: number | null
  mime: string | null
  created_by: Person | null
  created_at: string
}

export interface AuditEvent {
  id: string
  action: string
  summary_key: string | null
  params: Record<string, unknown>
  actor: string | null
  at: string
}

export interface AuditDetail extends AuditListItem {
  note: string | null
  notify_business: boolean
  categories: AuditCategory[]
  members: Person[]
  items: AuditItem[]
  findings: Finding[]
  evidence: Evidence[]
  previous: {
    year: number
    score: number | null
    verdict: AuditVerdict | null
    marks: Record<string, AuditMark | null>
  } | null
  history: AuditEvent[]
  thresholds: Thresholds
  submitted_at: string | null
  submitted_by: Person | null
  /** Open complaints about the same business. */
  complaints: RelatedComplaint[]
}

export interface RelatedComplaint {
  id: string
  code: string
  title: string
  status: ComplaintStatus
}

export interface OpenFinding extends Finding {
  audit_code: string
  company: string
}

export interface AuditSummary {
  year: number
  thresholds: Thresholds
  total: number
  average: number | null
  assessed: number
  counts: Record<AuditTab, number>
  categories: { category: AuditCategory; pct: number | null }[]
  non_compliant: AuditListItem[]
  upcoming: AuditListItem[]
  findings: OpenFinding[]
  load: { lead: Person; open: number; total: number }[]
}

export interface HistoryRow {
  project_id: string
  name: string
  company: string
  province: string | null
  scores: (number | null)[]
  trend: number | null
  latest: { audit_id: string; tab: AuditTab }
}

export interface AuditHistory {
  years: number[]
  averages: (number | null)[]
  rows: HistoryRow[]
}

export interface Criterion {
  id: string
  code: string
  category: AuditCategory
  name: string
  weight: number
  is_mandatory: boolean
  pass_if: string
  partial_if: string | null
  evidence_hint: string | null
  sectors: Sector[]
  is_active: boolean
}

export interface CriteriaLibrary {
  items: Criterion[]
  thresholds: Thresholds
  weight_total: number
}

export interface AuditOptions {
  auditors: Person[]
  projects: {
    id: string
    code: string
    name: string
    company: string
    province: string | null
    last: {
      year: number
      score: number | null
      verdict: AuditVerdict | null
    } | null
  }[]
}

export interface AuditPayload {
  project_id: string
  type: AuditType
  year: number
  visit_date: string
  due_date: string | null
  lead_id: string
  member_ids: string[]
  categories: AuditCategory[]
  note: string | null
  notify_business: boolean
}

export interface MarkPayload {
  item_id: string
  result: AuditMark | null
  note: string | null
}

export type CriterionPayload = Omit<Criterion, 'id' | 'code' | 'is_active'>

export interface AuditListParams {
  tab?: AuditTab
  q?: string
  province_id?: string
  lead_id?: string
  project_id?: string
  limit?: number
  offset?: number
}

// ─── URL search ──────────────────────────────────────────────────────────────

export interface AuditListSearch {
  tab?: AuditTab
  q?: string
  province?: string
  lead?: string
  page?: number
}

export function parseAuditListSearch(
  raw: Record<string, unknown>
): AuditListSearch {
  return {
    tab: oneOf(AUDIT_TABS, raw.tab),
    q: searchText(raw.q),
    province: searchId(raw.province),
    lead: searchId(raw.lead),
    page: searchPage(raw.page),
  }
}

export interface AuditDetailSearch {
  tab?: DetailTab
  print?: true
  /** Set after "ສົ່ງຜົນ" / "ເປີດການກວດສອບ" — shows the success banner once. */
  done?: 'submitted' | 'created'
}

export function parseAuditDetailSearch(
  raw: Record<string, unknown>
): AuditDetailSearch {
  return {
    tab: oneOf(DETAIL_TABS, raw.tab),
    print: searchFlag(raw.print),
    done: oneOf(['submitted', 'created'] as const, raw.done),
  }
}

export interface AuditHistorySearch {
  year?: number
  q?: string
}

const year = (v: unknown): number | undefined => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : undefined
}

export function parseAuditHistorySearch(
  raw: Record<string, unknown>
): AuditHistorySearch {
  return { year: year(raw.year), q: searchText(raw.q) }
}

export function parseYearSearch(raw: Record<string, unknown>): {
  year?: number
} {
  return { year: year(raw.year) }
}

/** `/audits/new?project&label&type` — prefill from a complaint's "ເປີດການກວດຕິດຕາມ". */
export interface AuditNewSearch {
  project?: string
  label?: string
  type?: AuditType
}

export function parseAuditNewSearch(
  raw: Record<string, unknown>
): AuditNewSearch {
  return {
    project: searchId(raw.project),
    label: searchText(raw.label),
    type: oneOf(AUDIT_TYPES, raw.type),
  }
}
