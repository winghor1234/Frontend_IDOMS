import {
  gradeServer,
  isClientOwnedRejection,
  type ReviewIssue,
  type RowMeta,
  type ServerRejection,
} from '@/shared/import/review'

import type { UserImportPreviewRow } from '../api/use-import-users'
import { findDuplicates } from './dedup'
import { snapshotOf } from './issues'
import type { ImportRowValues } from './rows'
import { validateUserRow } from './validate'

/**
 * One row's verdict: is it importable, and what is wrong with it.
 *
 * The single value the review grid renders per row, folding THREE independent sources into one
 * answer:
 *   1. local shape validation (`validate`);
 *   2. whole-file duplicate detection (`dedup`) — which a chunked commit cannot do server-side;
 *   3. the server's dry run, the only thing that knows this org's real roles, existing
 *      members and remaining user seats.
 *
 * Keeping it derived — a `useMemo`, never state — is what stops the three drifting apart as the
 * operator edits.
 *
 * `action` is `UPDATE` when the dry run matched the email to a member the org already has — the
 * row will change that person rather than invite a new one, and a blank cell keeps what is stored.
 */
export interface RowVerdict extends ServerRejection {
  /** Importable. A row that is not stays on screen to be fixed, and is simply not sent. */
  ok: boolean
  action: 'CREATE' | 'UPDATE' | 'ERROR'
  /** The org's spelling of the member an UPDATE row matched, for the badge. */
  matchedName: string | null
  issues: ReviewIssue[]
  /**
   * How many problems the badge should claim.
   *
   * NOT `issues.length`: a row rejected only by the dry run (a role that resolves to nothing here)
   * has no local issue, and the badge would read "0 problems" on a row that is plainly blocked.
   */
  problemCount: number
  /** The row's key was edited after the preview, so the verdict describes a different person. */
  serverStale: boolean
  /** The column the rejection is about, while it still blocks the row. */
  serverField: string | null
  /**
   * This row was refused for lack of a user seat, not for anything in its cells.
   *
   * Surfaced separately because it is the one rejection an operator cannot fix by editing: the
   * banner and the Check step count these to say how many seats short the file is.
   */
  seatBlocked: boolean
}

/**
 * Compute a verdict per row, index-aligned with `rows`.
 *
 * `meta` travels WITH the rows rather than being keyed by position, so adding or removing a row in
 * the grid cannot leave a verdict attached to its neighbour.
 */
export function buildVerdicts(
  rows: ImportRowValues[],
  meta: RowMeta<UserImportPreviewRow>[]
): RowVerdict[] {
  const duplicates = findDuplicates(rows)

  return rows.map((row, index) => {
    const issues = [...validateUserRow(row), ...(duplicates.get(index) ?? [])]
    // A verdict the client owns outright is dropped rather than reconciled — see
    // `CLIENT_OWNED_SERVER_CODES`. Removing one of two duplicate rows would otherwise leave the
    // survivor blocked as a duplicate of a row that no longer exists.
    const raw = meta[index]?.server
    const server = isClientOwnedRejection(raw?.code) ? undefined : raw
    const grade = gradeServer(server, meta[index]?.snapshot, snapshotOf(row))

    const ok = issues.length === 0 && !grade.blocks
    const action: RowVerdict['action'] = !ok
      ? 'ERROR'
      : server && !grade.stale && server.status === 'UPDATE'
        ? 'UPDATE'
        : 'CREATE'
    const live = !grade.stale && !grade.fixed

    return {
      ok,
      action,
      matchedName: grade.stale ? null : (server?.detail?.matched_name ?? null),
      issues,
      problemCount: issues.length > 0 ? issues.length : grade.blocks ? 1 : 0,
      // `seatLimitExceeded` names no field, so `gradeServer` can never stale it — which is right:
      // editing a cell does not free a seat. It clears only when the row is removed or the
      // operator re-uploads against a higher limit.
      seatBlocked: grade.blocks && server?.code === 'seatLimitExceeded',
      // Dropped once the operator has edited the cell it names: the sentence quotes a value that is
      // no longer on screen, and leaving it there reads as "your fix did not work".
      serverMessage: live ? (server?.message ?? null) : null,
      serverStale: grade.stale,
      serverField: grade.blocks ? (server?.field ?? null) : null,
      serverCode: grade.blocks ? (server?.code ?? null) : null,
      serverParams: grade.blocks ? (server?.detail ?? null) : null,
    }
  })
}

/** How many rows are importable — the number on the submit button. */
export const countValid = (verdicts: RowVerdict[]): number =>
  verdicts.filter((v) => v.ok).length

/** How many rows the user limit has no room for — what the seat banner counts. */
export const countSeatBlocked = (verdicts: RowVerdict[]): number =>
  verdicts.filter((v) => v.seatBlocked).length

/** How many importable rows change a member the org already has rather than inviting one. */
export const countUpdates = (verdicts: RowVerdict[]): number =>
  verdicts.filter((v) => v.ok && v.action === 'UPDATE').length
