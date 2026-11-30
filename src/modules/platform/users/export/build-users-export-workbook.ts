import { format } from 'date-fns'
import type {
  DataSheet,
  DataWorkbookSpec,
  WorkbookProgress,
} from '@/shared/export'
import { downloadDataWorkbook } from '@/shared/export'
import type {
  ExportLookups,
  ExportSheetHandle,
  ExportSheetId,
  MatchResult,
} from '@/shared/export/sheet/export-sheet'
import type { ExportFormValues } from '@/shared/export/sheet/values'

import { MAX_IMPORT_ROWS } from '../import/parseWorkbook'
import { USERS_EXPORT_SHEETS } from './users-export-sheets'
import { usersEntityValues } from './users-export-values'

/**
 * Turning loaded rows + filter values into the workbook. Kept pure and separate from the page so
 * a test can build a file from fixtures without React.
 */

/**
 * The sheets with a genuine import counterpart (`/platform/users/import`). A sheet with no
 * importer must not be warned about as "too big to re-import" — that would promise a round trip
 * that was never possible at any size.
 */
const REIMPORTABLE: ReadonlySet<ExportSheetId> = new Set(['Users'])

export interface UsersSheetPlan {
  id: ExportSheetId
  sheet: ExportSheetHandle
  /** Which rows survived the filters. Not yet cells — see `MatchResult`. */
  matched: MatchResult
  /** Rows the sheet has in total, before filtering. */
  total: number
  truncated: boolean
}

export interface UsersExportPlan {
  sheets: UsersSheetPlan[]
  totalRows: number
  sheetCount: number
  estimatedCells: number
  truncated: boolean
  /** Sheets over the importer's row cap — see {@link REIMPORTABLE}. */
  notReimportable: ExportSheetId[]
}

export interface BuildUsersPlanInput {
  values: ExportFormValues
  lookups: ExportLookups
  rowsById: ReadonlyMap<
    ExportSheetId,
    { rows: readonly unknown[]; total: number; truncated: boolean }
  >
  allowed: ReadonlySet<ExportSheetId>
}

export function buildUsersExportPlan({
  values,
  lookups,
  rowsById,
  allowed,
}: BuildUsersPlanInput): UsersExportPlan {
  const sheets: UsersSheetPlan[] = []
  let totalRows = 0
  let sheetCount = 0
  let estimatedCells = 0
  let truncated = false
  const notReimportable: ExportSheetId[] = []

  for (const sheet of USERS_EXPORT_SHEETS) {
    const entity = usersEntityValues(values, sheet.id)
    if (!entity.included || !allowed.has(sheet.id)) continue

    const loaded = rowsById.get(sheet.id)
    const matched = sheet.match(loaded?.rows ?? [], {
      values: entity.filters,
      dateBounds: sheet.hasDates ? values.dateRange : undefined,
      dateTarget: values.dateTarget,
      lookups,
    })

    sheets.push({
      id: sheet.id,
      sheet,
      matched,
      total: loaded?.total ?? 0,
      truncated: loaded?.truncated ?? false,
    })
    totalRows += matched.matched + matched.childRows
    sheetCount += 1 + sheet.childSheets.length
    // `childCells`, not `childRows × one width`: a sheet may have several children of different
    // widths, and no single width is right for all of them.
    estimatedCells +=
      matched.matched * sheet.columns.length + matched.childCells
    truncated = truncated || Boolean(loaded?.truncated)
    if (
      REIMPORTABLE.has(sheet.id) &&
      (matched.matched > MAX_IMPORT_ROWS || matched.childRows > MAX_IMPORT_ROWS)
    ) {
      notReimportable.push(sheet.id)
    }
  }

  return {
    sheets,
    totalRows,
    sheetCount,
    estimatedCells,
    truncated,
    notReimportable,
  }
}

/** `platform-users-2026-09-05.xlsx`, stamped in LOCAL time (not UTC, which can name yesterday). */
export function usersExportFileName(now: Date = new Date()): string {
  return `platform-users-${format(now, 'yyyy-MM-dd')}.xlsx`
}

export function usersPlanToSpec(
  plan: UsersExportPlan,
  fileName: string,
  provenance: string[],
  lookups: ExportLookups
): DataWorkbookSpec {
  const sheets: DataSheet[] = []
  for (const entry of plan.sheets) {
    const selection = entry.sheet.materialize(entry.matched, lookups)
    sheets.push({
      sheetName: entry.id,
      columns: entry.sheet.columns,
      // An entity that matched nothing STILL gets its sheet, headers and all — an absent sheet
      // reads as "this entity does not exist" where an empty one reads as "nothing matched".
      rows: selection.rows,
    })
    for (const child of selection.children) {
      sheets.push({
        sheetName: child.sheetName,
        columns: child.columns,
        rows: child.rows,
      })
    }
  }
  return { fileName, sheets, provenance }
}

export interface RunUsersExportOptions {
  provenance: string[]
  lookups: ExportLookups
  onProgress?: (progress: WorkbookProgress) => void
  now?: Date
}

export function runUsersExport(
  plan: UsersExportPlan,
  { provenance, lookups, onProgress, now }: RunUsersExportOptions
): Promise<void> {
  const fileName = usersExportFileName(now)
  return downloadDataWorkbook(
    usersPlanToSpec(plan, fileName, provenance, lookups),
    onProgress
  )
}
