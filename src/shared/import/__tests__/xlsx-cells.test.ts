import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'

import { buildTemplateWorkbook, displayHeader } from '../template'
import { headerKey, mapHeaders, mapPrefixedColumns } from '../xlsx-cells'

/**
 * The required-column marker must be invisible to every reader.
 *
 * `template.ts` writes `name *` on a required header so an operator can see what they have to fill
 * in. Every importer looks columns up by their bare key. If those two ever disagree the failure is
 * silent and total: the column maps to nothing, every row reads as blank, and the file imports as
 * hundreds of empty rows rather than erroring. These tests are the join between them.
 */

/** A one-row sheet whose header cells are exactly `headers`. */
async function sheetWithHeaders(headers: string[]) {
  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet('S')
  ws.addRow(headers)
  return ws
}

describe('headerKey', () => {
  it.each([
    ['name', 'name'],
    ['name *', 'name'],
    ['name*', 'name'],
    ['  Name  *  ', 'name'],
    ['Display Order', 'display order'],
    ['quota:Downtown *', 'quota:downtown'],
  ])('%j → %j', (input, expected) => {
    expect(headerKey(input)).toBe(expected)
  })

  it('leaves a star that is not trailing alone', () => {
    expect(headerKey('a*b')).toBe('a*b')
  })
})

describe('displayHeader → headerKey', () => {
  /**
   * The existing cases above hardcode the literal string `'name *'` — they would keep passing
   * even if `template.ts`'s private `REQUIRED_MARKER` changed spelling, because nothing ties them
   * to the actual writer. Round-tripping through `displayHeader` is what binds the two: whatever a
   * template writes for a required column, `headerKey` must fold back to the bare key.
   */
  it.each(['name', 'display_order', 'quota:downtown', 'name:ja'])(
    "a required %j column's written header folds back to itself",
    (key) => {
      const written = displayHeader({ key, header: key, required: true })
      expect(headerKey(written)).toBe(key)
    }
  )

  it('an optional column round-trips unchanged too', () => {
    const written = displayHeader({ key: 'notes', header: 'notes' })
    expect(headerKey(written)).toBe('notes')
  })
})

describe('mapHeaders', () => {
  it('maps starred and bare headers to the same key', async () => {
    const bare = await sheetWithHeaders(['name', 'code'])
    const starred = await sheetWithHeaders(['name *', 'code *'])
    const aliases = { name: 'name', code: 'code' } as const

    expect([...mapHeaders(bare, aliases).entries()]).toEqual([
      [1, 'name'],
      [2, 'code'],
    ])
    expect([...mapHeaders(starred, aliases).entries()]).toEqual([
      [1, 'name'],
      [2, 'code'],
    ])
  })
})

describe('mapPrefixedColumns', () => {
  it('strips the marker from the label, so it still matches a branch by name', async () => {
    const ws = await sheetWithHeaders([
      'name',
      'quota:Downtown *',
      'rate:Airport',
    ])
    expect(mapPrefixedColumns(ws, ['quota', 'rate'])).toEqual([
      { colNumber: 2, prefix: 'quota', label: 'Downtown' },
      { colNumber: 3, prefix: 'rate', label: 'Airport' },
    ])
  })
})

describe('buildTemplateWorkbook → mapHeaders round trip', () => {
  it('a generated template parses back through the key it was built from', async () => {
    const blob = await buildTemplateWorkbook({
      fileName: 't.xlsx',
      sheetName: 'Things',
      columns: [
        { key: 'name', header: 'name', required: true, note: 'The name.' },
        { key: 'code', header: 'code', required: true },
        { key: 'description', header: 'description' },
      ],
    })

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(await blob.arrayBuffer())
    const ws = workbook.getWorksheet('Things')
    if (!ws) throw new Error('sheet missing')

    // What the operator sees...
    expect(ws.getRow(1).getCell(1).value).toBe('name *')
    expect(ws.getRow(1).getCell(3).value).toBe('description')
    // ...and what the importer reads.
    expect([
      ...mapHeaders(ws, {
        name: 'name',
        code: 'code',
        description: 'description',
      }).entries(),
    ]).toEqual([
      [1, 'name'],
      [2, 'code'],
      [3, 'description'],
    ])
  })

  it('freezes and filters the header row, and legends the marker', async () => {
    const blob = await buildTemplateWorkbook({
      fileName: 't.xlsx',
      sheetName: 'Things',
      columns: [{ key: 'name', header: 'name', required: true }],
    })
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(await blob.arrayBuffer())

    const ws = workbook.getWorksheet('Things')
    expect(ws?.views?.[0]).toMatchObject({ state: 'frozen', ySplit: 1 })
    expect(ws?.autoFilter).toBeTruthy()

    // A required column with no notes still earns an Instructions sheet, for the legend alone.
    const guide = workbook.getWorksheet('Instructions')
    expect(String(guide?.getRow(2).getCell(1).value)).toContain('* = required')
  })
})
