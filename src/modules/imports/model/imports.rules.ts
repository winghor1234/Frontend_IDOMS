import type { Tone } from '@/modules/common/components/status-chip'
import type {
  ImportResult,
  ImportRow,
  Job,
  JobStep,
  Mapping,
  RowError,
  WizardStep,
} from './types'

const EDITABLE = ['UPLOADED', 'MAPPED', 'VALIDATED']

/** Which screen a job shows: the requested step while it can still change, else its progress / result. */
export type JobScreen = JobStep | 'progress' | 'result' | 'cancelled'
export function screenOf(
  job: Pick<Job, 'status'>,
  wanted?: JobStep
): JobScreen {
  if (job.status === 'IMPORTING') return 'progress'
  if (job.status === 'IMPORTED') return 'result'
  if (job.status === 'CANCELLED') return 'cancelled'
  if (job.status === 'VALIDATED') return wanted ?? 'validate'
  return wanted === 'map' ? 'map' : 'preview'
}

/** Stepper position (0-based); past the last step = every step done. */
export function stepAt(screen: WizardStep | JobScreen): number {
  if (screen === 'progress') return 6
  if (screen === 'result' || screen === 'cancelled') return 7
  return ['type', 'upload', 'preview', 'map', 'validate', 'duplicates'].indexOf(
    screen
  )
}

export const canAbort = (job: Pick<Job, 'status' | 'mine'>): boolean =>
  job.mine && EDITABLE.includes(job.status)

/** Spreadsheet column letters: 0 → A, 25 → Z, 26 → AA. */
export function columnLetter(i: number): string {
  let n = i + 1
  let out = ''
  while (n > 0) {
    const r = (n - 1) % 26
    out = String.fromCharCode(65 + r) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

export const unmappedRequired = (
  fields: Job['fields'],
  mapping: Mapping
): string[] =>
  fields
    .filter((f) => f.required && (mapping[f.key] ?? null) === null)
    .map((f) => f.key)

/** A field's cell as read from the file (before any typed fix). */
export const cellOf = (row: ImportRow, mapping: Mapping, field: string) => {
  const ix = mapping[field]
  return ix === null || ix === undefined ? '' : (row.cells[ix] ?? '')
}

export type LineState = 'wrong' | 'fixed' | 'skipped'
export interface ErrorLine {
  key: string
  row: ImportRow
  field: string
  value: string
  error: RowError | null
  state: LineState
}

/**
 * The validate table: one line per problem of each row; a repaired row ("ທັງໝົດທີ່ເຄີຍຜິດ")
 * shows one line per field the user changed.
 */
export function errorLines(
  rows: readonly ImportRow[],
  mapping: Mapping
): ErrorLine[] {
  return rows.flatMap((row): ErrorLine[] => {
    if (row.errors.length) {
      return row.errors.map((error, i) => ({
        key: `${row.id}-${i}`,
        row,
        field: error.field,
        value: row.data[error.field] ?? '',
        error,
        state: row.ignored ? 'skipped' : 'wrong',
      }))
    }
    return Object.keys(row.data)
      .filter((f) => row.data[f] !== cellOf(row, mapping, f).trim())
      .map((field) => ({
        key: `${row.id}-${field}`,
        row,
        field,
        value: cellOf(row, mapping, field),
        error: null,
        state: 'fixed',
      }))
  })
}

/** Who a row is about, for the table ("ຟາມ ປາກຊ່ອງ ກາເຟ", "OB-2612-014", "TIN 0100-…"). */
export function whoOf(data: Record<string, string>): string {
  if (data.name) return data.name
  if (data.obligation_code) return data.obligation_code
  return data.tin ? `TIN ${data.tin}` : ''
}

export const percent = (done: number, total: number): number =>
  total <= 0 ? 0 : Math.min(100, Math.round((done / total) * 100))

export const RESULT_TONE: Record<ImportResult | 'OPEN', Tone> = {
  DONE: 'ok',
  PARTIAL: 'warn',
  FAILED: 'bad',
  CANCELLED: 'muted',
  OPEN: 'info',
}

/** Whether the new value differs from the one in the system (highlighted on the card). */
export const changed = (
  old: readonly [string, string][],
  key: string,
  value: string
) => {
  const before = old.find(([k]) => k === key)
  return !!before && before[1] !== value
}

/** Rows of the file that did not reach the system (wrong, skipped or failed). */
export const notImported = (j: Pick<Job, 'total_rows' | 'imported_rows'>) =>
  Math.max(j.total_rows - j.imported_rows, 0)

/** Errors whose hint is part of the sentence ("ຊ້ຳກັບແຖວ 5"); other hints are a suggested value. */
const INLINE_HINT = ['DUP_IN_FILE', 'NOT_PAYABLE', 'OTHER_BRANCH']
export const hintIsInline = (code: string): boolean =>
  INLINE_HINT.includes(code)

export const MAX_FILE_BYTES = 10 * 1024 * 1024
export type FileProblem = 'wrongType' | 'tooLarge'
export function fileProblem(
  file: Pick<File, 'name' | 'size'>
): FileProblem | null {
  if (!/\.(xlsx|csv)$/i.test(file.name)) return 'wrongType'
  return file.size > MAX_FILE_BYTES ? 'tooLarge' : null
}

export const fileSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

/** Columns of the file for the map step: the header text, or "ຖັນ A" when row 1 is data. */
export const columnNames = (headers: readonly string[], headerRow: boolean) =>
  headers.map((h, i) => ({
    index: i,
    letter: columnLetter(i),
    name: headerRow ? h.trim() : '',
  }))

/** A column chosen for two fields (the server refuses it). */
export const usedTwice = (mapping: Mapping): boolean => {
  const cols = Object.values(mapping).filter((c): c is number => c !== null)
  return new Set(cols).size !== cols.length
}

export const CHANGED_SINCE_CHECK = 'CHANGED_SINCE_CHECK'

/** Why a row did not reach the system, for the result list. */
export type FailReason =
  | { kind: 'changed' }
  | { kind: 'commit'; message: string }
  | { kind: 'errors'; errors: RowError[]; skipped: boolean }
export function failReasonOf(
  row: Pick<ImportRow, 'commit_error' | 'errors' | 'ignored'>
): FailReason {
  if (row.commit_error === CHANGED_SINCE_CHECK) return { kind: 'changed' }
  if (row.commit_error) return { kind: 'commit', message: row.commit_error }
  return { kind: 'errors', errors: row.errors, skipped: row.ignored }
}

/** Where "ຕໍ່ໄປ" leads after an import of this kind. */
export const NEXT_LINK = {
  COMPANY: '/projects',
  REPORT_ROUND: '/obligations',
  PAYMENT: '/finance/payments',
} as const
