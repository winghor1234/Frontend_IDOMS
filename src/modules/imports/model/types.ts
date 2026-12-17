import {
  oneOf,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'

export const IMPORT_TYPES = ['COMPANY', 'REPORT_ROUND', 'PAYMENT'] as const
export type ImportType = (typeof IMPORT_TYPES)[number]

export const RESULTS = [
  'DONE',
  'PARTIAL',
  'FAILED',
  'CANCELLED',
  'OPEN',
] as const
export type ImportResult = Exclude<(typeof RESULTS)[number], 'OPEN'>
export type ImportStatus =
  | 'UPLOADED'
  | 'MAPPED'
  | 'VALIDATED'
  | 'IMPORTING'
  | 'IMPORTED'
  | 'CANCELLED'

export type RowAction = 'SKIP' | 'UPDATE' | 'CREATE'
export type RowView = 'errors' | 'open' | 'duplicates' | 'failed'

export interface JobListItem {
  id: string
  code: string
  type: ImportType
  file_name: string
  status: ImportStatus
  result: ImportResult | null
  total_rows: number
  imported_rows: number
  created_rows: number
  updated_rows: number
  skipped_rows: number
  failed_rows: number
  created_by: string | null
  created_at: string
  imported_at: string | null
}

export type Mapping = Record<string, number | null>

export interface Job extends JobListItem {
  file_size: number
  sheet_name: string | null
  header_row: boolean
  first_row_no: number
  headers: string[]
  mapping: Mapping
  fields: { key: string; required: boolean }[]
  preview: { row_no: number; cells: string[] }[]
  counts: { total: number; valid: number; invalid: number; duplicate: number }
  plan: { create: number; update: number; skip: number }
  processed_rows: number
  mine: boolean
}

export interface RowError {
  field: string
  code: string
  hint?: string
}

/** [field key, shown value] */
export type Pair = [string, string]

export interface MatchCard {
  title: string
  key: string
  old: Pair[]
  new: Pair[]
  can_update: boolean
  can_create: boolean
  update_block?: string
}

export interface ImportRow {
  id: string
  row_no: number
  data: Record<string, string>
  cells: string[]
  errors: RowError[]
  fixed: boolean
  ignored: boolean
  duplicate_of: string | null
  match: MatchCard | null
  action: RowAction
  outcome: 'CREATED' | 'UPDATED' | 'SKIPPED' | 'FAILED' | null
  commit_error: string | null
}

export interface ImportSummary {
  types: {
    type: ImportType
    last: { code: string; at: string } | null
    can_run: boolean
    required: string[]
  }[]
  month: { files: number; imported_rows: number; total_rows: number }
  recent: JobListItem[]
}

export interface HistoryParams {
  q?: string
  type?: ImportType
  result?: (typeof RESULTS)[number]
  limit: number
  offset: number
}

// ─── URL search ──────────────────────────────────────────────────────────────

export interface HistorySearch {
  q?: string
  type?: ImportType
  result?: (typeof RESULTS)[number]
  page?: number
}
export const parseHistorySearch = (
  s: Record<string, unknown>
): HistorySearch => ({
  q: searchText(s.q),
  type: oneOf(IMPORT_TYPES, s.type),
  result: oneOf(RESULTS, s.result),
  page: searchPage(s.page),
})

export const WIZARD_STEPS = [
  'type',
  'upload',
  'preview',
  'map',
  'validate',
  'duplicates',
  'import',
] as const
export type WizardStep = (typeof WIZARD_STEPS)[number]

export interface StartSearch {
  type?: ImportType
}
export const parseStartSearch = (s: Record<string, unknown>): StartSearch => ({
  type: oneOf(IMPORT_TYPES, s.type),
})

/** The steps a job page shows (the first two live on /imports/new). */
export const JOB_STEPS = ['preview', 'map', 'validate', 'duplicates'] as const
export type JobStep = (typeof JOB_STEPS)[number]
export interface JobSearch {
  step?: JobStep
}
export const parseJobSearch = (s: Record<string, unknown>): JobSearch => ({
  step: oneOf(JOB_STEPS, s.step),
})
