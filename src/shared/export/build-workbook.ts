import type { Workbook, Worksheet } from 'exceljs'

import {
  displayHeader,
  READ_ONLY_FONT_ARGB,
  type TemplateColumn,
} from '@/shared/import/template'

import { NUMBER_FORMAT } from './number-cell'

/**
 * Writing REAL DATA to an `.xlsx`, as the twin of `shared/import/template.ts`.
 *
 * WORKER-SAFE, and split out from `data-workbook.ts` to stay that way. It runs inside
 * `workbook.worker.ts`, where there is no `window` and no `document` — so it must not reach the
 * `@/shared/import` barrel (which re-exports React components) or anything that touches the DOM.
 * That is why `displayHeader` is imported from `import/template` by path rather than from the
 * barrel beside it: importing the barrel silently sent every export back to the main thread.
 *
 * Two reasons this is a separate writer rather than a `TemplateSpec` with `exampleRows` filled in
 * (which is the trick `failed-rows-workbook.ts` plays, and it is fine at the scale it runs at):
 *
 * 1. The template stamps a `list` data-validation on every enum column for 200–500 rows. On a real
 *    export that is tens of thousands of validation records describing constraints the rows
 *    already satisfy — pure file size, and Excel is visibly slower opening it.
 * 2. Numbers. The template writes whatever it is handed; an exporter has to guarantee no cell
 *    acquires a `.00`, which means numeric columns need a pinned format. See `number-cell.ts`.
 *
 * What it deliberately KEEPS from the template: the sheet names, and `displayHeader` for the
 * header text. That is the whole round-trip contract — a file written here re-imports through
 * `parseSetupWorkbook` because both sides read their headers from the same `TemplateColumn[]`.
 */

const HEADER_FILL_ARGB = 'FFEFEFEF'
const REQUIRED_FILL_ARGB = 'FFFDE7E9'
const REQUIRED_FONT_ARGB = 'FFB42318'

/** What a mapped row may put in a cell. `null` writes an empty cell. */
export type CellValue = string | number | null

/** One sheet of the export: the entity's columns, and the rows that survived its filters. */
export interface DataSheet {
  sheetName: string
  columns: TemplateColumn[]
  /** Keyed by column `key`. A sheet with zero rows is still written, headers only. */
  rows: Record<string, CellValue>[]
}

export interface DataWorkbookSpec {
  fileName: string
  sheets: DataSheet[]
  /**
   * Lines for a trailing read-only sheet recording what produced the file — the date range, the
   * per-entity filters, the row counts. Without it a workbook found in a downloads folder three
   * weeks later is unfalsifiable: there is no way to tell a filtered export from a full one.
   */
  provenance?: string[]
}

/** The provenance sheet's name. Not a `SheetId`, so the importer ignores it. */
const PROVENANCE_SHEET = 'Filters'

/**
 * True when a column holds numbers. Driven by the data rather than declared per column: the
 * template columns carry no type, and inferring from the first non-null value is right for every
 * column in this workbook (each is homogeneous — a price column is prices all the way down).
 */
function isNumericColumn(
  rows: Record<string, CellValue>[],
  key: string
): boolean {
  for (const row of rows) {
    const value = row[key]
    if (value === null || value === undefined || value === '') continue
    return typeof value === 'number'
  }
  return false
}

function writeSheet(workbook: Workbook, sheet: DataSheet): void {
  const ws: Worksheet = workbook.addWorksheet(sheet.sheetName)
  ws.columns = sheet.columns.map((column) => ({
    header: displayHeader(column),
    key: column.key,
    width: Math.max(16, displayHeader(column).length + 6),
  }))

  const headerRow = ws.getRow(1)
  headerRow.eachCell((cell, colNumber) => {
    const column = sheet.columns[colNumber - 1]
    const required = column?.required === true
    // Same rule as the template (`shared/import/template.ts`): read-only reads as "don't type
    // here" — italic and grey, never the required red, never bold.
    cell.font = column?.readOnly
      ? { italic: true, color: { argb: READ_ONLY_FONT_ARGB } }
      : required
        ? { bold: true, color: { argb: REQUIRED_FONT_ARGB } }
        : { bold: true }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: required ? REQUIRED_FILL_ARGB : HEADER_FILL_ARGB },
    }
    // A data export has no Instructions sheet to hold the column's note, so it rides on the
    // header cell itself — the one place left to explain what a computed column means.
    if (column?.note) cell.note = column.note
  })
  // Same as the template: these sheets are read sideways, and twenty columns scroll the name out
  // of view long before you reach the column you came for.
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: Math.max(1, sheet.columns.length) },
  }

  for (const row of sheet.rows) {
    ws.addRow(
      sheet.columns.map((column) => {
        const value = row[column.key]
        return value === undefined ? null : value
      })
    )
  }

  // State `General` on numeric columns explicitly. It is already the default, and exceljs omits
  // it when saving rather than writing a style record — so this asserts intent for anyone adding
  // column styling later, and is not what makes the no-`.00` rule hold. What makes it hold is
  // that the values are real numbers and data cells carry no style at all.
  sheet.columns.forEach((column, index) => {
    if (!isNumericColumn(sheet.rows, column.key)) return
    ws.getColumn(index + 1).numFmt = NUMBER_FORMAT
  })
}

function writeProvenance(workbook: Workbook, lines: string[]): void {
  const ws = workbook.addWorksheet(PROVENANCE_SHEET)
  ws.getColumn(1).width = 110
  const title = ws.addRow(['What is in this file'])
  title.font = { bold: true, size: 14 }
  ws.addRow([])
  for (const line of lines) ws.addRow([line])
}

/** Which sheet is being written, for a progress readout during a long export. */
export interface WorkbookProgress {
  sheetName: string
  index: number
  total: number
}

/**
 * Builds the `.xlsx` bytes. Runs wherever it is called — worker, main thread, or Node under
 * vitest — because nothing above touches the DOM.
 *
 * Returns an `ArrayBuffer` rather than a `Blob` so the worker can TRANSFER it back instead of
 * structured-cloning a second copy of a multi-megabyte file. `Blob` is applied at the edge.
 */
export async function buildWorkbookBuffer(
  spec: DataWorkbookSpec,
  onProgress?: (progress: WorkbookProgress) => void
): Promise<ArrayBuffer> {
  // Lazy, like the template builder — exceljs is ~900kB and belongs nowhere near the main bundle.
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'NAFRI'
  workbook.created = new Date()

  const total = spec.sheets.length
  spec.sheets.forEach((sheet, index) => {
    onProgress?.({ sheetName: sheet.sheetName, index, total })
    writeSheet(workbook, sheet)
  })
  if (spec.provenance?.length) writeProvenance(workbook, spec.provenance)

  return toArrayBuffer(await workbook.xlsx.writeBuffer())
}

/**
 * exceljs types `writeBuffer()` as returning a `Buffer`, and in the browser it hands back that
 * shim — a `Uint8Array` view — rather than a bare `ArrayBuffer`.
 *
 * Casting it to `ArrayBuffer` compiles and is a lie, and the lie only surfaces at the one place
 * the difference matters: `postMessage`'s transfer list, which rejects a view with "value at
 * index 0 does not have a transferable type" and sends every export back to the main thread.
 *
 * The view usually spans its whole backing buffer, in which case that buffer is handed over
 * as-is; a partial view has to be copied, because transferring the backing store would detach
 * bytes that are not ours.
 */
function toArrayBuffer(out: unknown): ArrayBuffer {
  if (!ArrayBuffer.isView(out)) return out as ArrayBuffer
  const { buffer, byteOffset, byteLength } = out
  return byteOffset === 0 && byteLength === buffer.byteLength
    ? (buffer as ArrayBuffer)
    : (buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer)
}
