import {
  oneOf,
  searchFlag,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import { SECTORS, type Sector } from '@/modules/projects/model/types'

export const KINDS = [
  'BUSINESS',
  'OBLIGATION',
  'PAYMENT',
  'COMPLIANCE',
  'AUDIT',
  'OVERDUE',
  'NOTIFICATION',
] as const
export type ReportKind = (typeof KINDS)[number]

export const COMPLIANCE = ['OK', 'PARTIAL', 'NON', 'WAIT'] as const
export type Compliance = (typeof COMPLIANCE)[number]

export const QUARTERS = [1, 2, 3, 4] as const
export const GROUPS = ['sector', 'province'] as const
export type GroupBy = (typeof GROUPS)[number]
export const FORMATS = ['XLSX', 'PDF'] as const
export type ReportFormat = (typeof FORMATS)[number]

/** One business in the chosen period; money is a decimal string. */
export interface ReportRow {
  project_id: string
  code: string
  name: string
  company: string
  tin: string
  sector: Sector
  province: string | null
  district: string | null
  compliance: Compliance
  score: number | null
  billed: string
  paid: string
  pending: string
  owed: string
  chased: number
  overdue: string
  overdue_days: number
  verified: string
  verifying: string
  main_bank: string | null
  sent: number
  failed: number
  channels: string[]
}

export interface ReportData {
  as_of: string
  from: string
  to: string
  rows: ReportRow[]
  months: { month: number; received: string }[]
}

export interface ExportItem {
  id: string
  kind: ReportKind
  format: ReportFormat
  file_name: string
  filters: ReportFilters & { summary?: boolean; chart?: boolean }
  filter_label: string
  rows: number
  status: 'READY' | 'FAILED' | 'EXPIRED'
  error: string | null
  created_by: string | null
  created_at: string
}

/** What the API filters by (the URL keeps the same keys). */
export interface ReportFilters {
  year?: number
  quarter?: number
  province_id?: string
  district_id?: string
  sector?: Sector
  compliance?: Compliance
  q?: string
}

export interface ReportSearch extends ReportFilters {
  /** No kind = the overview. */
  kind?: ReportKind
  group?: GroupBy
  page?: number
  sort?: 'asc' | 'desc'
}

const searchYear = (v: unknown): number | undefined => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : undefined
}

export const parseFilters = (s: Record<string, unknown>): ReportFilters => ({
  year: searchYear(s.year),
  quarter: oneOf(QUARTERS, Number(s.quarter)),
  province_id: searchId(s.province_id),
  district_id: searchId(s.district_id),
  sector: oneOf(SECTORS, s.sector),
  compliance: oneOf(COMPLIANCE, s.compliance),
  q: searchText(s.q),
})

export const parseReportSearch = (
  s: Record<string, unknown>
): ReportSearch => ({
  ...parseFilters(s),
  kind: oneOf(KINDS, s.kind),
  group: oneOf(GROUPS, s.group),
  page: searchPage(s.page),
  sort: oneOf(['asc', 'desc'] as const, s.sort),
})

export interface ExportsSearch {
  q?: string
  format?: ReportFormat
  page?: number
}
export const parseExportsSearch = (
  s: Record<string, unknown>
): ExportsSearch => ({
  q: searchText(s.q),
  format: oneOf(FORMATS, s.format),
  page: searchPage(s.page),
})

export interface PreviewSearch extends ReportFilters {
  kind?: ReportKind
  /** Opened by "ສ້າງໄຟລ໌ PDF": print as soon as the data is in. */
  print?: true
  /** Unticked in the export dialog. */
  summary?: false
  chart?: false
}
export const parsePreviewSearch = (
  s: Record<string, unknown>
): PreviewSearch => ({
  ...parseFilters(s),
  kind: oneOf(KINDS, s.kind),
  print: searchFlag(s.print),
  summary: s.summary === false || s.summary === 'false' ? false : undefined,
  chart: s.chart === false || s.chart === 'false' ? false : undefined,
})
