import { describe, expect, it } from 'vitest'

import {
  buildFailedRowsSpec,
  buildTemplateWorkbook,
  type TemplateSpec,
} from '@/shared/import'

import { parseUsersWorkbook } from '../parseWorkbook'
import { USER_TEMPLATE_SPEC } from '../template'

/**
 * The parser against the workbook it actually receives.
 *
 * The round trip is the whole point. Asserting the alias map in isolation proves nothing about the
 * file an operator downloads: the template stars its required columns (`email *`), so a lookup that
 * skipped the marker matched every OPTIONAL column and dropped exactly the ones that matter. The
 * rows still arrived — carrying a name and no email — and were rejected as "an
 * email address is required" against data plainly visible in the operator's own sheet.
 */

/** Build a spec into the `.xlsx` `File` the page would hand the parser. */
async function asFile(spec: TemplateSpec): Promise<File> {
  const blob = await buildTemplateWorkbook(spec)
  return new File([blob], spec.fileName, { type: blob.type })
}

const templateFile = () => asFile(USER_TEMPLATE_SPEC)

describe('parseUsersWorkbook', () => {
  it('reads every column of the template it ships with, stars and all', async () => {
    const rows = await parseUsersWorkbook(await templateFile())

    // The spec's two example rows, in order.
    expect(rows).toHaveLength(2)
    expect(rows[0]).toEqual({
      email: 'noy@example.la',
      name: 'Noy Souk',
      role: 'Member',
      staff_id: 'S-014',
      staff_title: 'Coordinator',
      staff_note: 'Weekends only',
      barcode: '',
      sheet_row: 2,
    })
    // The second row exercises the blank optional columns.
    expect(rows[1]).toMatchObject({
      email: 'kham@example.la',
      staff_id: '',
      sheet_row: 3,
    })
  })

  it('maps the required columns, which is what the star broke', async () => {
    // Asserted separately from the round trip above so a regression reads as "required columns
    // dropped" rather than "some field changed".
    const [row] = await parseUsersWorkbook(await templateFile())
    expect(row?.email).not.toBe('')
    expect(row?.role).not.toBe('')
  })

  it('accepts a header row without the marker', async () => {
    // Templates saved before the marker existed, and hand-typed sheets, must keep working.
    const bare = await asFile({
      ...USER_TEMPLATE_SPEC,
      columns: USER_TEMPLATE_SPEC.columns?.map((column) => ({
        ...column,
        required: false,
      })),
    })
    const rows = await parseUsersWorkbook(bare)
    expect(rows[0]?.email).toBe('noy@example.la')
    expect(rows[0]?.role).toBe('Member')
  })

  it('re-reads its own failed-rows export', async () => {
    // "Download the failures, fix them, re-upload" writes through the same starred header writer,
    // so a marker-blind parser broke the retry loop as well as the first upload.
    const failed = buildFailedRowsSpec(
      USER_TEMPLATE_SPEC,
      {
        Users: [
          {
            email: 'kham@example.la',
            name: 'Kham Vong',
            role: 'Manager',
            staff_id: '',
            staff_title: 'Team lead',
            staff_note: '',
            barcode: 'BDG-0002',
          },
        ],
      },
      'users-failed-rows.xlsx'
    )
    const rows = await parseUsersWorkbook(await asFile(failed))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      email: 'kham@example.la',
      role: 'Manager',
      barcode: 'BDG-0002',
    })
  })

  it('rejects a sheet whose headers are all unrecognized, naming what it saw', async () => {
    const foreign = await asFile({
      fileName: 'other.xlsx',
      sheetName: 'People',
      columns: [
        { key: 'a', header: 'first_name', required: true },
        { key: 'b', header: 'mail_address' },
      ],
      exampleRows: [{ a: 'Noy', b: 'noy@example.la' }],
    })
    await expect(parseUsersWorkbook(foreign)).rejects.toMatchObject({
      issue: {
        code: 'unknownColumns',
        // The star is kept in the message: it is how the header reads on the operator's screen.
        params: { sheet: 'People', columns: 'first_name *, mail_address' },
      },
    })
  })
})
