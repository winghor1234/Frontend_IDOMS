import type { Row, Worksheet } from 'exceljs'

/**
 * Reading `.xlsx` cells, sheets and headers — the part every importer needs and none should
 * re-implement.
 *
 * An exceljs cell value is not a string: depending on how the operator produced the file it can be
 * a number, a Date, a formula result, rich text, a hyperlink object, or an error. Each importer
 * that grew its own `normalizeCell` grew its own set of blind spots, so this is the one copy.
 */

/**
 * Flatten any exceljs cell value to trimmed text.
 *
 * Order matters: a formula cell carries both a `formula` and a `result`, and rich text carries a
 * `richText` array — reading either with `String(value)` yields `[object Object]`, which then fails
 * validation as a mysterious unparseable cell.
 */
export function normalizeCell(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object') {
    const v = value as Record<string, unknown>
    if (typeof v.text === 'string') return v.text.trim()
    if ('result' in v) return normalizeCell(v.result)
    if (Array.isArray(v.richText)) {
      return (v.richText as Array<{ text?: string }>)
        .map((part) => part.text ?? '')
        .join('')
        .trim()
    }
    if ('hyperlink' in v && typeof v.hyperlink === 'string') {
      return v.hyperlink.trim()
    }
    if ('error' in v) return ''
  }
  return String(value).trim()
}

/**
 * The `*` a template puts on a required column's header, plus any space before it.
 *
 * The marker is decoration — `template.ts` renders it so an operator can see at a glance which
 * columns they must fill — so it must never reach a lookup. Stripping it here rather than teaching
 * every module's alias map about a second spelling is what keeps templates downloaded before the
 * marker existed parsing identically to ones downloaded after.
 */
const REQUIRED_MARKER = /\s*\*+\s*$/

/** A header cell reduced to its lookup form: no required marker, trimmed, lowercased. */
export function headerKey(value: unknown): string {
  return normalizeCell(value).replace(REQUIRED_MARKER, '').trim().toLowerCase()
}

/**
 * Map the header row to `Map<columnNumber, field>` for a fixed column set.
 *
 * `keyByHeader` should carry tolerant aliases (spaced, singular, legacy) — an operator who renamed
 * "display_order" to "Display Order" has done nothing wrong. A trailing `*` is stripped before the
 * lookup, so `name` and `name *` are the same column.
 */
export function mapHeaders<K extends string>(
  sheet: Worksheet,
  keyByHeader: Record<string, K>
): Map<number, K> {
  const byColumn = new Map<number, K>()
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const key = keyByHeader[headerKey(cell.value)]
    if (key) byColumn.set(colNumber, key)
  })
  return byColumn
}

/** One dynamic, per-org column: `quota:Main Branch`, `rate:Airport`, `hours:Downtown`. */
export interface PrefixedColumn {
  colNumber: number
  /** The prefix that matched, lowercased. */
  prefix: string
  /** Everything after the colon, exactly as the operator typed it in the header. */
  label: string
}

/**
 * Detect `<prefix>:<label>` columns for any of `prefixes`.
 *
 * Per-org columns (one per branch, say) are what let a template express a branch×value matrix
 * without an extra join sheet the operator has to keep in step. The label is preserved verbatim so
 * it can be matched back to a branch by name.
 */
export function mapPrefixedColumns(
  sheet: Worksheet,
  prefixes: readonly string[]
): PrefixedColumn[] {
  const columns: PrefixedColumn[] = []
  sheet.getRow(1).eachCell((cell, colNumber) => {
    // Marker stripped for the same reason `mapHeaders` strips it, and it matters more here: the
    // label is matched back to a branch by NAME, so a required `quota:Downtown *` would
    // otherwise look for a branch called "Downtown *" and resolve nothing.
    const header = normalizeCell(cell.value).replace(REQUIRED_MARKER, '')
    const separator = header.indexOf(':')
    if (separator <= 0) return
    const prefix = header.slice(0, separator).trim().toLowerCase()
    if (!prefixes.includes(prefix)) return
    const label = header.slice(separator + 1).trim()
    if (label) columns.push({ colNumber, prefix, label })
  })
  return columns
}

/** Read one data row's mapped cells into a record, and report whether any cell was non-blank. */
export function readRow<K extends string>(
  row: Row,
  byColumn: Map<number, K>
): { values: Partial<Record<K, string>>; hasAny: boolean } {
  const values: Partial<Record<K, string>> = {}
  let hasAny = false
  byColumn.forEach((key, colNumber) => {
    const text = normalizeCell(row.getCell(colNumber).value)
    values[key] = text
    if (text !== '') hasAny = true
  })
  return { values, hasAny }
}

/** Find a worksheet by name, case- and whitespace-insensitively. */
export function sheetByName(
  sheets: Worksheet[],
  name: string
): Worksheet | undefined {
  const lower = name.trim().toLowerCase()
  return sheets.find((s) => s.name.trim().toLowerCase() === lower)
}

/** Load a `File` into an exceljs workbook, lazy-importing the library. */
export async function loadWorkbook(file: File) {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  return workbook
}
