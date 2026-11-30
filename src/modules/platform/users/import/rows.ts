/**
 * Import rows for the bulk user import, on the house RHF stack. The `.xlsx` is parsed to these
 * values in the browser ([[parseWorkbook]]), the operator edits them in the review grid
 * ([[ImportReviewGrid]]), and on submit they map to the JSON payload. Validation lives in
 * [[validate]], not a zod schema — see the docblock there.
 *
 * Every cell is plain text: the role is named rather than picked, so the operator is typing a role
 * name a server they cannot see has to resolve. RHF supplies row keys, so there is no manual `id`.
 */
export interface ImportRowValues {
  email: string
  name: string
  role: string
  staff_id: string
  staff_title: string
  staff_note: string
  /** The member's badge barcode. Blank on an existing member keeps the stored one. */
  barcode: string
  /**
   * The row's real line in the operator's spreadsheet, for display only.
   *
   * NOT an identifier: `eachRow` skips blank lines, so this is not the array index, and the server
   * numbers rows by their position in the payload. Anything that has to map a result back to a row
   * uses that position — see `failed-rows.ts`.
   */
  sheet_row: number
}

/** The spreadsheet-backed columns. `sheet_row` is parser output, not a cell. */
export type ImportRowField = Exclude<keyof ImportRowValues, 'sheet_row'>

/** The whole form value: a list of rows. */
export interface ImportFormValues {
  rows: ImportRowValues[]
}

/** The JSON row shape posted to `POST /users/import` (the backend tolerates string | number | null). */
export interface ImportUserPayloadRow {
  email: string
  name: string | null
  role: string
  staff_id: string | null
  staff_title: string | null
  staff_note: string | null
  barcode: string | null
}

/**
 * A fresh blank row. Unlike the catalogue importers there are no useful defaults to seed: every
 * required column here names something specific to this org.
 */
export function blankRow(sheetRow = 0): ImportRowValues {
  return {
    email: '',
    name: '',
    role: '',
    staff_id: '',
    staff_title: '',
    staff_note: '',
    barcode: '',
    sheet_row: sheetRow,
  }
}

/** Build a form row from raw cell strings (used by the workbook parser). */
export function makeRow(
  values: Partial<Record<ImportRowField, string>>,
  sheetRow = 0
): ImportRowValues {
  return {
    email: values.email ?? '',
    name: values.name ?? '',
    role: values.role ?? '',
    staff_id: values.staff_id ?? '',
    staff_title: values.staff_title ?? '',
    staff_note: values.staff_note ?? '',
    barcode: values.barcode ?? '',
    sheet_row: sheetRow,
  }
}

const orNull = (raw: string): string | null => raw.trim() || null

/** Map an edited form row to the JSON payload row (blank text → null). */
export function toPayloadRow(row: ImportRowValues): ImportUserPayloadRow {
  return {
    // Lowercased on the server too; done here as well so the payload matches what the preview
    // was asked about, and so the dedup key the grid computes is the key the server uses.
    email: row.email.trim().toLowerCase(),
    name: orNull(row.name),
    role: row.role.trim(),
    staff_id: orNull(row.staff_id),
    staff_title: orNull(row.staff_title),
    staff_note: orNull(row.staff_note),
    barcode: orNull(row.barcode),
  }
}
