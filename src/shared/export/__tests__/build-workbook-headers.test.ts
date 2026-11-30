import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'

import { READ_ONLY_FONT_ARGB } from '@/shared/import/template'

import type { DataSheet } from '../build-workbook'
import { buildDataWorkbook } from '../data-workbook'

/**
 * The one place a `readOnly` column's styling is asserted end to end: a data export has no
 * Instructions sheet, so its header row is the only place a computed column reads as "don't
 * type here" and carries its note — see `build-workbook.ts`'s `writeSheet`.
 */

const REQUIRED_FONT_ARGB = 'FFB42318'

const SHEET: DataSheet = {
  sheetName: 'S',
  columns: [
    { key: 'name', header: 'name', required: true },
    { key: 'qty', header: 'qty' },
    {
      key: 'unit_cost',
      header: 'unit_cost',
      readOnly: true,
      note: 'Read-only — computed on export, ignored on import.',
    },
  ],
  rows: [{ name: 'Alice', qty: 3, unit_cost: 9000 }],
}

async function loadSheet() {
  // `buildDataWorkbook` (a `Blob`), read back via `.arrayBuffer()` — the same round trip every
  // other test in this app uses (`export-workbook.test.ts` etc). `buildWorkbookBuffer` itself
  // returns a raw, worker-transferable `ArrayBuffer` that isn't reliably `exceljs`-loadable
  // straight from a Node-realm buffer under jsdom.
  const blob = await buildDataWorkbook({ fileName: 'x.xlsx', sheets: [SHEET] })
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await blob.arrayBuffer())
  const ws = workbook.getWorksheet('S')
  if (!ws) throw new Error('sheet not written')
  return ws
}

describe('writeSheet header styling', () => {
  it('marks a required header bold and red', async () => {
    const ws = await loadSheet()
    const cell = ws.getRow(1).getCell(1)
    expect(cell.font?.bold).toBe(true)
    expect(cell.font?.color?.argb).toBe(REQUIRED_FONT_ARGB)
  })

  it('marks a readOnly header italic and grey, and carries its note', async () => {
    const ws = await loadSheet()
    const cell = ws.getRow(1).getCell(3)
    expect(cell.font?.italic).toBe(true)
    expect(cell.font?.color?.argb).toBe(READ_ONLY_FONT_ARGB)
    expect(cell.font?.bold).toBeFalsy()
    expect(cell.note).toBe(SHEET.columns[2]?.note)
  })

  it('leaves a plain header bold with no colour and no note', async () => {
    const ws = await loadSheet()
    const cell = ws.getRow(1).getCell(2)
    expect(cell.font?.bold).toBe(true)
    expect(cell.font?.color).toBeUndefined()
    expect(cell.note).toBeUndefined()
  })

  it('writes a numeric value as a real number, with no style on the data cell', async () => {
    const ws = await loadSheet()
    const dataCell = ws.getRow(2).getCell(2)
    // No trailing `.00`: a real `number`, under the implicit `General` format — `numFmt` itself
    // round-trips as unset, per `build-workbook.ts`'s own note that `General` is the default
    // exceljs omits rather than writes out as a style record.
    expect(dataCell.value).toBe(3)
    expect(dataCell.numFmt).toBeUndefined()
    expect(dataCell.font).toBeUndefined()
    expect(dataCell.fill).toBeUndefined()
  })
})
