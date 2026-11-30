import { downloadFailedRows, type ImportResultItem } from '@/shared/import'

import type { ImportRowValues } from './rows'
import { USER_TEMPLATE_SPEC } from './template'

/**
 * Which of the submitted rows the server refused.
 *
 * Matched on POSITION IN THE SUBMITTED ARRAY, not on `sheet_row`. The server derives `row_number`
 * from a row's index in the payload it received (`row_offset + index + 2`), and the payload is the
 * VALID rows only — so with three rows skipped, `row_number` and the operator's spreadsheet line
 * diverge by three and matching on `sheet_row` silently returns the wrong rows.
 */
export function selectFailedRows<T>(
  valid: T[],
  items: ImportResultItem[]
): T[] {
  const failed = new Set(
    items
      .filter((item) => item.status === 'FAILED')
      .map((item) => item.row_number - 2)
  )
  return valid.filter((_row, index) => failed.has(index))
}

/**
 * A typed row back in the template's cell shape. Keys MUST equal the template's column keys or the
 * cell is dropped. Shared with the setup import's Users adapter so both re-exports agree.
 */
export function toSheetCells(row: ImportRowValues): Record<string, string> {
  return {
    email: row.email,
    name: row.name,
    role: row.role,
    staff_id: row.staff_id,
    staff_title: row.staff_title,
    staff_note: row.staff_note,
    barcode: row.barcode,
  }
}

/** Re-emit the failures as a fresh `.xlsx` in the template's shape, ready to fix and re-upload. */
export function downloadFailedUserRows(rows: ImportRowValues[]): Promise<void> {
  return downloadFailedRows(
    USER_TEMPLATE_SPEC,
    { Users: rows.map(toSheetCells) },
    'users-failed-rows.xlsx'
  )
}
