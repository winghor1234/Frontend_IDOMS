import type { TFunction } from 'i18next'

import {
  cell,
  inlineFields,
  moduleIssue,
  type ReviewIssue,
  type RowSnapshot,
  resolveReviewIssue,
  resolveServerMessage as resolveShared,
  type ServerRejection,
  snapshot,
} from '@/shared/import/review'

import type { ImportRowValues } from './rows'

/** Every `users.import.*` key this module reads, bound once. */
export const I18N_PREFIX = 'users.import'

/** `iss('emailRequired', 'email')` → `users.import.validation.emailRequired` on `email`. */
export const iss = moduleIssue(`${I18N_PREFIX}.validation`)

/**
 * Every column the row card renders a control for.
 *
 * This is a CONTRACT with `ImportRowFields`: a problem naming a column that is not here falls back
 * to the row banner rather than being handed to an input nobody can see. All eight always render,
 * so `RowVisibility.hidden` is never populated for this module.
 */
export const USER_INLINE_FIELDS = inlineFields([
  'email',
  'name',
  'role',
  'staff_id',
  'staff_title',
  'staff_note',
  'barcode',
])

/** The sentence under one control, when several rules land on the same field. */
export const resolveIssues = (t: TFunction, items: ReviewIssue[]): string =>
  items.map((item) => resolveReviewIssue(t, item)).join(' · ')

/** The server's rejection, translated — module copy first, then shared, then its English. */
export const resolveServerMessage = (
  t: TFunction,
  verdict: ServerRejection
): string => resolveShared(t, I18N_PREFIX, verdict)

/**
 * The cells the server resolves, snapshotted per column.
 *
 * `email` is here as well as being the match key: it is what the server looks a membership up BY,
 * so an already-a-member rejection is cleared by editing it. `role` is the relation, and clears
 * its own rejection independently.
 *
 * `seatLimitExceeded` carries no field on purpose, so no cell edit can stale it — which is correct:
 * only removing a row or raising the limit frees a seat.
 */
export function snapshotOf(row: ImportRowValues): RowSnapshot {
  return snapshot(cell(row.email), {
    email: cell(row.email),
    role: cell(row.role),
    // A `barcodeForbidden` / `barcodeInvalid` rejection clears when this cell is edited.
    barcode: cell(row.barcode),
  })
}
