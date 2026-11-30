import { describe, expect, it } from 'vitest'

import type { UserImportPreviewRow } from '../../api/use-import-users'
import { snapshotOf } from '../issues'
import { blankRow, type ImportRowValues } from '../rows'
import { validateUserRow } from '../validate'
import { buildVerdicts, countUpdates, countValid } from '../verdicts'

/**
 * The users verdict since the import became an upsert: an email the dry run matched to a live
 * member is an UPDATE (blank cells keep what is stored), and the cell that used to be
 * required locally — role — is now the server's call, because only it knows
 * whether the row is a new member (required) or an existing one (blank = keep).
 */

const row = (over: Partial<ImportRowValues> = {}): ImportRowValues => ({
  ...blankRow(2),
  email: 'noy@dokchampa.la',
  name: 'Noy Souk',
  role: 'Member',
  ...over,
})

const meta = (rows: ImportRowValues[], server?: UserImportPreviewRow) =>
  rows.map((r) => ({ server, snapshot: snapshotOf(r) }))

describe('validateUserRow', () => {
  it('no longer requires a role locally — the exported owner row may have none', () => {
    expect(validateUserRow(row({ role: '' }))).toEqual([])
  })

  it('still caps the badge barcode at 64 characters', () => {
    const issues = validateUserRow(row({ barcode: 'x'.repeat(65) }))
    expect(issues).toEqual([
      expect.objectContaining({
        key: 'users.import.validation.barcodeTooLong',
        field: 'barcode',
      }),
    ])
  })
})

describe('buildVerdicts', () => {
  it('marks a server UPDATE as an update, naming the member it matched', () => {
    const rows = [row()]
    const [verdict] = buildVerdicts(
      rows,
      meta(rows, {
        row_number: 2,
        status: 'UPDATE',
        detail: { matched_name: 'Noy S.', matched_by: 'email' },
      })
    )
    expect(verdict).toMatchObject({
      ok: true,
      action: 'UPDATE',
      matchedName: 'Noy S.',
    })
    expect(countUpdates([verdict!])).toBe(1)
    expect(countValid([verdict!])).toBe(1)
  })

  it('falls back to CREATE once the email — the key — is edited after the dry run', () => {
    const rows = [row()]
    const seeded = meta(rows, {
      row_number: 2,
      status: 'UPDATE',
      detail: { matched_name: 'Noy S.', matched_by: 'email' },
    })
    const [verdict] = buildVerdicts(
      [row({ email: 'someone-else@dokchampa.la' })],
      seeded
    )
    expect(verdict).toMatchObject({ action: 'CREATE', matchedName: null })
  })

  it('places a server barcode rejection under the barcode cell and clears it on edit', () => {
    const rows = [row({ barcode: 'BDG-2' })]
    const seeded = meta(rows, {
      row_number: 2,
      status: 'ERROR',
      code: 'barcodeForbidden',
      field: 'barcode',
      message: 'changing a badge barcode needs the staff barcode permission',
    })
    const [blocked] = buildVerdicts(rows, seeded)
    expect(blocked).toMatchObject({
      ok: false,
      serverField: 'barcode',
      serverCode: 'barcodeForbidden',
    })
    const [cleared] = buildVerdicts([row({ barcode: '' })], seeded)
    expect(cleared?.ok).toBe(true)
  })

  it('treats a server roleRequired as a blocking, cell-placed rejection on a new member', () => {
    const rows = [row({ role: '' })]
    const [verdict] = buildVerdicts(
      rows,
      meta(rows, {
        row_number: 2,
        status: 'ERROR',
        code: 'roleRequired',
        field: 'role',
        message: 'role is required',
      })
    )
    expect(verdict).toMatchObject({ ok: false, serverField: 'role' })
  })
})
