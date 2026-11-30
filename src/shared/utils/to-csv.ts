import { downloadCsv } from '@/core/utils/download'
import { displayHeader, type TemplateColumn } from '@/shared/import'

/** RFC-4180 cell escaping. */
function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export type CsvColumn<T> = {
  header: string
  value: (item: T) => unknown
}

export function rowsToCsv<T>(items: T[], columns: CsvColumn<T>[]): string {
  const lines: string[] = [
    columns.map((c) => escapeCsvCell(c.header)).join(','),
  ]
  for (const item of items) {
    lines.push(columns.map((c) => escapeCsvCell(c.value(item))).join(','))
  }
  return lines.join('\n')
}

/**
 * Derive the CSV columns from an import template's own column list.
 *
 * The reason this exists: three list pages wrote their own CSV with their own hand-typed headers,
 * and every one of them had drifted from the module's importer. The branches export wrote
 * `Name, Code, Barcode, Status, …` in Title Case where the branches importer reads snake_case
 * keys, so that file could never be re-imported by the app that produced it — the operator's only
 * clue being a wall of "unrecognised column" on upload.
 *
 * `displayHeader`, so a CSV and the `.xlsx` carry the SAME header text down to the ` *` on a
 * required column. Every parser strips that marker through `headerKey()`, so it costs nothing and
 * leaves one rule instead of two.
 *
 * `readOnly` columns are kept: a CSV is read by people at least as often as by the importer, and
 * a computed column the parser ignores is exactly the sort of thing a reader wants.
 */
export function fromColumns<T>(
  columns: readonly TemplateColumn[],
  cellsOf: (item: T) => Record<string, unknown>
): CsvColumn<T>[] {
  return columns.map((column) => ({
    header: displayHeader(column),
    value: (item: T) => cellsOf(item)[column.key],
  }))
}

/** Build CSV from a column map and trigger a dated download. */
export function downloadRowsCsv<T>(
  filenamePrefix: string,
  items: T[],
  columns: CsvColumn<T>[]
): void {
  const csv = rowsToCsv(items, columns)
  const today = new Date().toISOString().slice(0, 10)
  downloadCsv(`${filenamePrefix}-${today}.csv`, csv)
}
