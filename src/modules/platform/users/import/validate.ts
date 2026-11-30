import type { ReviewIssue } from '@/shared/import/review'

import { iss } from './issues'
import type { ImportRowValues } from './rows'

/**
 * Per-row validation for the user import — plain functions, deliberately not a zod resolver.
 *
 * The grid must let the operator import the GOOD rows while the bad ones stay on screen. A
 * `zodResolver` over `{ rows: [...] }` cannot do that: `handleSubmit` refuses to fire while any row
 * is invalid. So React Hook Form is used purely as the field store, and validity is computed per
 * row here into a verdict the grid renders.
 *
 * Notice what is NOT checked here: **whether the role exists**, **whether the email
 * is already a member**, and — since the import became an upsert — **whether the role
 * is filled in at all**. Those are the dry run's job. A local existence check would compare
 * case-sensitively against a server that resolves case-insensitively. And a blank role cell is
 * required on a NEW member but means "keep" on an existing one, which only the server can tell
 * apart. The
 * preview answers all of these properly, names the cell, and clears itself when that cell is
 * edited (`roleRequired` comes back as a coded server rejection).
 */

const EMAIL_MAX = 320
const NAME_MAX = 120
const ROLE_MAX = 200
const STAFF_TEXT_MAX = 120
const STAFF_NOTE_MAX = 500
/** Mirrors `inviteUserSchema.barcode.max(64)`. */
const BARCODE_MAX = 64

/**
 * Good enough to catch a typo, deliberately not RFC 5322. The server validates properly; this only
 * spares the operator a round trip for an address with no `@` in it.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Every problem with one row.
 *
 * Reports ALL issues, not just the first: someone fixing a row wants to see everything wrong with
 * it in one pass, not play whack-a-mole through re-validation.
 */
export function validateUserRow(row: ImportRowValues): ReviewIssue[] {
  const issues: ReviewIssue[] = []

  const email = row.email.trim()
  if (!email) issues.push(iss('emailRequired', 'email'))
  else if (email.length > EMAIL_MAX) issues.push(iss('emailTooLong', 'email'))
  else if (!EMAIL_RE.test(email))
    issues.push(iss('emailInvalid', 'email', { value: email }))

  if (row.name.trim().length > NAME_MAX) issues.push(iss('nameTooLong', 'name'))

  if (row.role.trim().length > ROLE_MAX) issues.push(iss('roleTooLong', 'role'))

  if (row.staff_id.trim().length > STAFF_TEXT_MAX)
    issues.push(iss('staffIdTooLong', 'staff_id'))
  if (row.staff_title.trim().length > STAFF_TEXT_MAX) {
    issues.push(iss('staffTitleTooLong', 'staff_title'))
  }
  if (row.staff_note.trim().length > STAFF_NOTE_MAX) {
    issues.push(iss('staffNoteTooLong', 'staff_note'))
  }
  if (row.barcode.trim().length > BARCODE_MAX) {
    issues.push(iss('barcodeTooLong', 'barcode'))
  }

  return issues
}
