/**
 * Is the server's dry-run verdict still about what is on screen?
 *
 * This is what makes a rejected row fixable. Without it the operator is told "branch 'Nowhere' was
 * not found", fixes the cell, and the row stays blocked — because the verdict was computed once,
 * before the edit, and nothing re-runs it. The answer has to be derived from the row itself.
 *
 * The algorithm is `products/import/verdicts.ts:140-184`, copied verbatim in behaviour and
 * parameterised in data. Its two safety defaults are load-bearing and easy to get backwards; see
 * {@link gradeServer}.
 */

export interface RowSnapshot {
  /**
   * The MATCH key — "which record is this?". Distinct from `fields`, which answers "is the
   * complaint still about what is on screen?". Fixing a role does not change which member a
   * row updates, and changing an email does not fix a bad role.
   */
  key: string
  fields: Record<string, string>
}

/** The one normalisation every caller applies before comparing two cells. */
export const cell = (
  value: string | number | boolean | null | undefined
): string => (value == null ? '' : String(value)).trim().toLowerCase()

/**
 * A row's snapshot, with the `__resolution` catch-all appended.
 *
 * The catch-all is what a rejection that named NO column is graded against: any resolvable cell
 * changing is the best signal available in that case.
 */
export function snapshot(
  key: string,
  fields: Record<string, string>
): RowSnapshot {
  return {
    key,
    fields: { ...fields, __resolution: Object.values(fields).join('|') },
  }
}

/**
 * Rejection codes the CLIENT recomputes from the rows on every keystroke.
 *
 * `duplicateInFile` is about the FILE, not about the row — so per-field staleness cannot invalidate
 * it. Delete the row a duplicate collides with and the survivor's own cells are unchanged, which
 * reads as "unchanged, still blocked": the grid would insist a row is a duplicate of something that
 * is no longer there, with no cell the operator could edit to clear it.
 *
 * The client's own duplicate detection covers this rule exactly and is always current, so the
 * server's copy is dropped rather than reconciled. It still does its job on the commit, where it is
 * the only side that can see the whole file at once.
 */
export const CLIENT_OWNED_SERVER_CODES: ReadonlySet<string> = new Set([
  'duplicateInFile',
])

/** Should this server verdict be ignored in favour of the client's own, live, answer? */
export const isClientOwnedRejection = (code: string | undefined): boolean =>
  code != null && CLIENT_OWNED_SERVER_CODES.has(code)

export interface ServerGrade {
  /** The row's key was edited, so the verdict describes a different record. Never a blocker. */
  stale: boolean
  /** The operator changed the cell the server complained about. */
  fixed: boolean
  /** The rejection still stands and the row cannot be imported. */
  blocks: boolean
}

/** Just enough of a preview row to grade it. */
export interface GradableServerRow {
  status?: string
  field?: string
}

/**
 * Grade one row's server verdict against what is on screen now.
 *
 * Two defaults decide whether this is safe, and both point the same way — **when in doubt, keep the
 * row blocked**:
 *
 * - `?? current` / `?? key`: a MISSING snapshot reads as "not stale" and "not fixed". Defaulting to
 *   an empty string instead would make every row look edited and would stop blocking rows the
 *   server genuinely rejected.
 * - An UNRECOGNISED column name finds nothing on either side. Those two nothings compare equal,
 *   which reads as "unchanged", which keeps the row blocked.
 *
 * The field is reduced to its first segment: a server may name `variants.2` so the banner can say
 * which variant, while the snapshot tracks the variants column as a whole.
 */
export function gradeServer(
  server: GradableServerRow | undefined,
  previous: RowSnapshot | undefined,
  current: RowSnapshot
): ServerGrade {
  const stale = server != null && (previous?.key ?? current.key) !== current.key

  const watched = server?.field?.split('.')[0] ?? '__resolution'
  const fixed =
    server?.status === 'ERROR' &&
    (previous?.fields[watched] ?? current.fields[watched]) !==
      current.fields[watched]

  const blocks = server?.status === 'ERROR' && !stale && !fixed

  return { stale, fixed, blocks }
}
