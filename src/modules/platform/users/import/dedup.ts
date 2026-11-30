import type { ReviewIssue } from '@/shared/import/review'

import { iss } from './issues'
import type { ImportRowValues } from './rows'

/**
 * Whole-file duplicate detection on the key (the email, case-insensitively).
 *
 * Has to happen client-side: the commit is chunked, so each request only sees its own 25 rows and
 * the server's own duplicate check cannot span the file. The dry run does see everything at once,
 * but it runs before the operator edits anything — retype an address in the grid and only this
 * notices.
 *
 * Flags the LATER row, matching the server: the first occurrence is the one that imports.
 */
export function findDuplicates(
  rows: ImportRowValues[]
): Map<number, ReviewIssue[]> {
  const seen = new Map<string, number>()
  const byRow = new Map<number, ReviewIssue[]>()

  rows.forEach((row, index) => {
    const key = row.email.trim().toLowerCase()
    if (!key) return
    if (seen.has(key)) {
      byRow.set(index, [
        iss('duplicateEmail', 'email', { value: row.email.trim() }),
      ])
    } else {
      seen.set(key, index)
    }
  })

  return byRow
}
