import type { Workbook } from 'exceljs'

import { downloadBlob } from '@/core/utils/download'

import { headerKey } from './xlsx-cells'

/**
 * Client-side `.xlsx` template generation for the import flows. This is the browser twin of the
 * former backend `_shared/excel/template.ts`: a module supplies a {@link TemplateSpec} (columns +
 * examples + instructions) and the template is built and downloaded entirely in the browser, so the
 * backend never produces spreadsheets. exceljs is lazy-loaded (it is already the parser dependency)
 * to keep it out of the main bundle.
 *
 * A spec is either **single-sheet** (`sheetName` + `columns`, the original shape) or **multi-sheet**
 * (`sheets: TemplateSheet[]`), used when related rows live on separate sheets joined by a key column
 * (e.g. a parent sheet + its child rows). Both forms share one Instructions sheet.
 */

/** One template column. `enumValues` renders a dropdown; `note` documents the rule (Instructions sheet). */
export interface TemplateColumn {
  key: string
  header: string
  required?: boolean
  enumValues?: readonly string[]
  /**
   * Cross-sheet data-validation range formula (e.g. `Menus!$A$2:$A$501`) for the column's dropdown.
   * Takes precedence over `enumValues`; use it for long join-key lists that would blow Excel's
   * ~255-char inline-list cap. The referenced sheet must exist in the same workbook.
   */
  validationFormula?: string
  note?: string
  /**
   * This column is COMPUTED, not filled in — the export writes it, the parser ignores it.
   *
   * It exists so a value the operator wants to see in a downloaded workbook (a derived flag, a
   * roll-up) can live in the module's ONE column list instead of forking a second, export-only
   * list that nothing keeps in step. The alternative is to splice extra columns onto the import
   * spec at the export site, where no test compares the two sides.
   *
   * Consequences, all deliberate: it is rendered muted and italic rather than starred, it never
   * gets a dropdown (there is nothing to pick), it must never be `required`, and a module's header
   * alias map must not name it — see `readableColumns` below.
   */
  readOnly?: boolean
}

/** One data sheet in a multi-sheet template. */
export interface TemplateSheet {
  sheetName: string
  columns: TemplateColumn[]
  /** Example data rows (keyed by column key) written under the header to guide the user. */
  exampleRows?: Record<string, string | number | null>[]
  /** How many rows below the header get enum/range dropdowns applied. Defaults to {@link DEFAULT_VALIDATION_ROWS}. */
  validationRows?: number
  /**
   * This sheet is READ-ONLY reference data (a `Ref*` sheet of the org's real values), not a sheet
   * the operator fills in.
   *
   * It exists to be the target of the other sheets' dropdown ranges, so its `exampleRows` are the
   * whole point of it. {@link buildFailedRowsSpec} must leave them alone: blanking them the way it
   * blanks a data sheet's samples leaves every `Ref*!$A$2:$A$2001` range pointing at an empty sheet,
   * and the re-download an operator is meant to FIX their failures in arrives with dead dropdowns.
   */
  referenceData?: boolean
}

export interface TemplateSpec {
  fileName: string
  /** Single-sheet form (legacy). Provide these OR `sheets`. */
  sheetName?: string
  columns?: TemplateColumn[]
  /** Example data rows for the single-sheet form. */
  exampleRows?: Record<string, string | number | null>[]
  /** Multi-sheet form. Takes precedence over the single-sheet fields when present. */
  sheets?: TemplateSheet[]
  /** Extra free-text lines for the read-only "Instructions" sheet. */
  instructions?: string[]
}

const HEADER_FILL_ARGB = 'FFEFEFEF'
/** Required columns get a warmer fill and red text so they read as mandatory at a glance. */
const REQUIRED_FILL_ARGB = 'FFFDE7E9'
const REQUIRED_FONT_ARGB = 'FFB42318'
/**
 * Computed columns: muted, so they read as output rather than as a field to fill in.
 *
 * Exported — `shared/export/build-workbook.ts` applies the same colour to a `readOnly` header on
 * a DATA export, which has no Instructions sheet of its own to carry the read-only legend.
 */
export const READ_ONLY_FONT_ARGB = 'FF6B7280'
/** The marker appended to a required column's header. `xlsx-cells.ts` strips it before any lookup. */
const REQUIRED_MARKER = ' *'
const REQUIRED_LEGEND =
  '* = required. Columns marked with a red * must be filled in or the row is rejected; every other column is optional.'
const READ_ONLY_LEGEND =
  'Grey italic headers are read-only. They are exported for reference and ignored on import — editing them changes nothing.'
/** Rows (below the header) that get the enum/range dropdown applied by default. */
const DEFAULT_VALIDATION_ROWS = 200

/**
 * The header as written to the sheet — the key an importer reads is the marker-stripped form
 * (`xlsx-cells.ts: headerKey`).
 *
 * Exported so the data exporter writes byte-identical headers. A second copy of this one-liner is
 * how an exported workbook stops re-importing: the export drops the star, the importer's alias map
 * never notices because it strips stars anyway, and the two files look the same until the day the
 * marker changes on one side only.
 */
export const displayHeader = (column: TemplateColumn): string =>
  column.required ? `${column.header}${REQUIRED_MARKER}` : column.header

/**
 * The columns an importer can actually read back — every column except the computed ones.
 *
 * Used by the header alias maps and by the export/import parity test: a `readOnly` column has no
 * key on the way in, so asserting that its header round-trips through the alias map would fail on
 * a column that is behaving correctly.
 */
export const readableColumns = (
  columns: readonly TemplateColumn[]
): TemplateColumn[] => columns.filter((column) => !column.readOnly)

/**
 * Every header spelling a `readOnly` column answers to (both its `header` and its `key`,
 * normalized the same way a header ROW is read) — so a module's alias map can tell "unknown
 * header" apart from "known, but computed" without hand-writing the same set twice.
 *
 * A `readOnly` column is deliberately absent from `readableColumns` above, which keeps the API
 * from ever being sent a key it cannot write — but that same absence used to make a bespoke
 * header loop call the column "unrecognised", so re-importing a workbook this app had just
 * exported warned about the very columns the export put there. A header is either mapped
 * (writable), or in this set (expected but computed); only a header in neither is a genuine
 * surprise worth surfacing. Mirrors `setup-import/parse/parseSetupWorkbook.ts`'s former
 * module-local `computedHeaders`, lifted here so every importer shares one definition.
 */
export function computedHeaderKeys(
  columns: readonly TemplateColumn[]
): ReadonlySet<string> {
  const keys = new Set<string>()
  for (const column of columns) {
    if (!column.readOnly) continue
    keys.add(headerKey(column.header))
    keys.add(headerKey(column.key))
  }
  return keys
}

/** 0 → A, 25 → Z, 26 → AA. Spreadsheet columns are bijective base-26, not plain base-26. */
export function columnLetter(index: number): string {
  let letter = ''
  let n = index
  while (n >= 0) {
    letter = String.fromCharCode((n % 26) + 65) + letter
    n = Math.floor(n / 26) - 1
  }
  return letter
}

/**
 * An `A1`-style range over one column of a sheet, derived from the column ORDER.
 *
 * Never hand-write `Branches!$A$2:$A$501`. Inserting a column shifts every letter after it, and a
 * stale literal silently repoints a dropdown at the wrong column — the kind of break that looks
 * like "the picker is empty" rather than an error. `rows` must cover the sheet's `validationRows`.
 *
 * Sheet names are single-token on purpose: Excel requires `'Sheet Name'!$A$2` quoting, and none of
 * the ranges built here quote.
 */
export function columnRange(
  sheetName: string,
  columns: readonly TemplateColumn[],
  key: string,
  rows: number
): string {
  const index = columns.findIndex((column) => column.key === key)
  if (index < 0) {
    throw new Error(`columnRange: no column '${key}' on sheet '${sheetName}'`)
  }
  const letter = columnLetter(index)
  return `${sheetName}!$${letter}$2:$${letter}$${rows + 1}`
}

/**
 * Rows a template's dropdown ranges cover. Every module's cross-sheet picker validates to this
 * depth, so a relation typed on row 500 of a large setup workbook still gets a dropdown.
 */
export const VALIDATION_ROWS = 500

/**
 * `columnRange` with the house row count — the form every module's column list calls. Each
 * importer used to carry its own copy of this (and of `columnLetter`); the letter arithmetic
 * lives in one place now.
 */
export function rangeFor(
  sheetName: string,
  columns: readonly TemplateColumn[],
  key: string,
  rows: number = VALIDATION_ROWS
): string {
  return columnRange(sheetName, columns, key, rows)
}

/**
 * The `<name>` / `<name>_<machineKey>` column PAIR every cross-sheet relation is expressed as.
 *
 * The machine key wins when it is filled in and the name is the fallback when it is blank, so a
 * sheet written before the key columns existed still imports. A machine key that matches nothing
 * FAILS the row — it never quietly degrades to the name match, because a mistyped code that
 * resolved by name would write to a different record behind a row that reported success. The
 * rule is the backend's `resolveRelation`; this only lays the two columns out the same way in
 * every workbook.
 *
 * `machineKey` is `barcode` for relations keyed by a scan code, `code` for entities whose
 * org-unique key is a code rather than a scan code.
 */
export function relation(opts: {
  key: string
  required?: boolean
  nameNote: string
  keyNote: string
  machineKey?: 'barcode' | 'code'
  /** Dropdown range for the NAME cell, when the workbook carries the sheet it points at. */
  nameValidation?: string
  /** Dropdown range for the KEY cell. */
  keyValidation?: string
}): TemplateColumn[] {
  const suffix = opts.machineKey ?? 'barcode'
  return [
    {
      key: opts.key,
      header: opts.key,
      required: opts.required,
      note: opts.nameNote,
      validationFormula: opts.nameValidation,
    },
    {
      key: `${opts.key}_${suffix}`,
      header: `${opts.key}_${suffix}`,
      note: opts.keyNote,
      validationFormula: opts.keyValidation,
    },
  ]
}

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Normalize a spec to its list of data sheets (a legacy single-sheet spec → one entry). */
function normalizeSheets(spec: TemplateSpec): TemplateSheet[] {
  if (spec.sheets?.length) return spec.sheets
  if (spec.sheetName && spec.columns) {
    return [
      {
        sheetName: spec.sheetName,
        columns: spec.columns,
        exampleRows: spec.exampleRows,
      },
    ]
  }
  return []
}

/**
 * Write one data sheet: a bold, shaded header row (required columns starred and red), optional
 * example rows, and a `list` data-validation dropdown on every column that declares
 * `validationFormula` (cross-sheet range) or `enumValues` (inline list).
 *
 * The header is frozen and filtered because these sheets are read sideways: a template with twenty
 * columns scrolls the name out of view by the time you reach the column you are filling in.
 */
function writeSheet(workbook: Workbook, sheet: TemplateSheet): void {
  const ws = workbook.addWorksheet(sheet.sheetName)
  ws.columns = sheet.columns.map((column) => ({
    header: displayHeader(column),
    key: column.key,
    width: Math.max(16, displayHeader(column).length + 6),
  }))

  const headerRow = ws.getRow(1)
  headerRow.eachCell((cell, colNumber) => {
    const column = sheet.columns[colNumber - 1]
    const required = column?.required === true
    // Read-only reads as "don't type here": italic and grey, never the required red, and never
    // bold — bold is what marks the columns the operator is being asked to fill in.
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
  })
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: sheet.columns.length },
  }

  for (const example of sheet.exampleRows ?? []) {
    ws.addRow(sheet.columns.map((column) => example[column.key] ?? ''))
  }

  const validationRows = sheet.validationRows ?? DEFAULT_VALIDATION_ROWS
  sheet.columns.forEach((column, index) => {
    // Nothing to pick in a column the importer never reads.
    if (column.readOnly) return
    // A cross-sheet range formula (join keys) wins over an inline enum list; skip plain columns.
    const formulae = column.validationFormula
      ? [column.validationFormula]
      : column.enumValues?.length
        ? [`"${column.enumValues.join(',')}"`]
        : null
    if (!formulae) return
    const letter = ws.getColumn(index + 1).letter
    const error = column.enumValues?.length
      ? `Must be one of: ${column.enumValues.join(', ')}`
      : 'Pick a value from the list on the referenced sheet.'
    for (let row = 2; row <= validationRows + 1; row += 1) {
      ws.getCell(`${letter}${row}`).dataValidation = {
        type: 'list',
        allowBlank: !column.required,
        formulae,
        showErrorMessage: true,
        errorStyle: 'error',
        errorTitle: 'Invalid value',
        error,
      }
    }
  })
}

/**
 * Build a styled `.xlsx` template Blob from a spec: one or more data sheets (see {@link writeSheet})
 * plus a read-only "Instructions" sheet assembled from `spec.instructions` + each column's `note`
 * (note lines are prefixed with their sheet name when the template has more than one data sheet).
 */
export async function buildTemplateWorkbook(spec: TemplateSpec): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'NAFRI'

  const sheets = normalizeSheets(spec)
  for (const sheet of sheets) writeSheet(workbook, sheet)

  const multiSheet = sheets.length > 1
  const hasRequired = sheets.some((sheet) =>
    sheet.columns.some((column) => column.required)
  )
  const hasReadOnly = sheets.some((sheet) =>
    sheet.columns.some((column) => column.readOnly)
  )
  const notes = [
    ...(spec.instructions ?? []),
    ...sheets.flatMap((sheet) =>
      sheet.columns
        .filter((column) => column.note)
        // The starred form, so a note can be matched to the header it describes by eye.
        .map((column) =>
          multiSheet
            ? `[${sheet.sheetName}] ${displayHeader(column)} — ${column.note}`
            : `${displayHeader(column)} — ${column.note}`
        )
    ),
  ]
  if (notes.length || hasRequired || hasReadOnly) {
    const guide = workbook.addWorksheet('Instructions')
    guide.getColumn(1).width = 100
    const title = guide.addRow(['How to use this template'])
    title.font = { bold: true, size: 14 }
    if (hasRequired) {
      // Styled to match the headers it explains — a legend in the same grey as everything else is
      // one more line of prose in a sheet the operator is already skimming past.
      const legend = guide.addRow([REQUIRED_LEGEND])
      legend.font = { bold: true, color: { argb: REQUIRED_FONT_ARGB } }
    }
    if (hasReadOnly) {
      const legend = guide.addRow([READ_ONLY_LEGEND])
      legend.font = { italic: true, color: { argb: READ_ONLY_FONT_ARGB } }
    }
    guide.addRow([])
    for (const note of notes) guide.addRow([note])
  }

  const buffer = await workbook.xlsx.writeBuffer()
  return new Blob([buffer as unknown as ArrayBuffer], { type: XLSX_MIME })
}

/** Build the template and trigger a browser download. */
export async function downloadTemplate(spec: TemplateSpec): Promise<void> {
  const blob = await buildTemplateWorkbook(spec)
  downloadBlob(spec.fileName, blob)
}
