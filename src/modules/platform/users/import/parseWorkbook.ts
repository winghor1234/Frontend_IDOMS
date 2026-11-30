import { headerKey, normalizeCell, parseError } from '@/shared/import'

import { type ImportRowField, type ImportRowValues, makeRow } from './rows'

/** Mirrors the backend USER_IMPORT_MAX_ROWS cap on the PREVIEW (the commit chunks at 25). */
export const MAX_IMPORT_ROWS = 500

/**
 * Header label → row key, in `headerKey` form: lowercased and stripped of the template's required
 * marker. Includes tolerant spaced/alternative aliases (e.g. "e-mail" → email) so a lightly-
 * relabelled sheet still imports.
 *
 * Do NOT add starred spellings here. `email` and `email *` are the same column because the lookup
 * strips the marker, not because the map knows both — see the lookup below.
 */
const KEY_BY_HEADER: Record<string, ImportRowField> = {
  email: 'email',
  'e-mail': 'email',
  'email address': 'email',
  name: 'name',
  'full name': 'name',
  role: 'role',
  'role name': 'role',
  staff_id: 'staff_id',
  'staff id': 'staff_id',
  staff_title: 'staff_title',
  'staff title': 'staff_title',
  title: 'staff_title',
  staff_note: 'staff_note',
  'staff note': 'staff_note',
  note: 'staff_note',
  barcode: 'barcode',
  'badge barcode': 'barcode',
  badge: 'barcode',
}

/**
 * Parse the first worksheet of an `.xlsx` in the browser (exceljs, lazy-loaded so it stays out of
 * the main bundle). Row 1 is the header (matched case-insensitively to the template column keys),
 * data starts at row 2. Returns one editable row per non-blank data row.
 *
 * Failures are raised as CODES, not English sentences: these throw straight into a toast, and the
 * operators who most need bulk import read the least English. `resolveThrown` renders them.
 */
export async function parseUsersWorkbook(
  file: File
): Promise<ImportRowValues[]> {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(await file.arrayBuffer())
  } catch {
    throw parseError('unreadableFile')
  }
  const sheet = workbook.worksheets[0]
  if (!sheet) return []

  const keyByColumn = new Map<number, ImportRowField>()
  const unrecognized: string[] = []
  sheet.getRow(1).eachCell((cell, colNumber) => {
    // `headerKey`, not `label.toLowerCase()`: the template stars its REQUIRED columns, so this
    // header row reads `email *`, `role *`. A raw lookup misses exactly those two
    // and silently drops the columns — the row then arrives with a name and no email, and is
    // rejected as "an email address is required" for data the operator can see in their own file.
    const label = normalizeCell(cell.value)
    const key = KEY_BY_HEADER[headerKey(cell.value)]
    if (key) keyByColumn.set(colNumber, key)
    // Reported in the operator's spelling, star included — it is what they see on screen.
    else if (label) unrecognized.push(label)
  })
  if (keyByColumn.size === 0) {
    // Naming the headers we DID see is what turns "no recognizable header row" into something
    // actionable — usually the operator renamed a column or exported from another tool.
    throw parseError('unknownColumns', {
      sheet: sheet.name,
      columns: unrecognized.join(', '),
    })
  }

  const rows: ImportRowValues[] = []
  let dataRowCount = 0
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return
    const values: Partial<Record<ImportRowField, string>> = {}
    let hasAny = false
    keyByColumn.forEach((key, colNumber) => {
      const text = normalizeCell(row.getCell(colNumber).value)
      values[key] = text
      if (text !== '') hasAny = true
    })
    if (!hasAny) return
    dataRowCount += 1
    // Keep counting past the cap so the message can say HOW far over, rather than just "too many".
    if (dataRowCount > MAX_IMPORT_ROWS) return
    rows.push(makeRow(values, rowNumber))
  })
  if (dataRowCount > MAX_IMPORT_ROWS) {
    throw parseError('tooManyRows', {
      count: dataRowCount,
      max: MAX_IMPORT_ROWS,
    })
  }
  return rows
}
