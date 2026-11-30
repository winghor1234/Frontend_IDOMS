/**
 * Which of a row's problems can be shown under an actual input, and which cannot.
 *
 * A field name is a COLUMN, not a promise that a control renders there — an importer that shows
 * per-branch values as read-only chips has no input to hang "not a number" on, and handing it one
 * would delete the message from the screen. So placement is an ALLOW-LIST of the fields a module's
 * row card actually renders, and anything else comes back as an orphan for the row banner.
 *
 * Two design choices keep it module-agnostic:
 *
 * - Visibility is a set of hidden PATTERNS rather than a fixed boolean, so a module can gate a
 *   conditionally-rendered field (one that only shows for a given mode) without this file
 *   knowing its domain.
 * - The issue type is generic, so a module can carry whatever shape it likes as long as it names a
 *   field.
 */

/** `variants.3.name` → `variants.#.name`, so one allow-list entry covers every index. */
export const patternOf = (field: string): string =>
  field
    .split('.')
    .map((segment) => (/^\d+$/.test(segment) ? '#' : segment))
    .join('.')

/**
 * What of this row is currently mounted.
 *
 * A collapsed row renders no fields at all, so everything belongs in its banner — that is the point
 * of the collapsed view, not a degradation of it.
 */
export interface RowVisibility {
  rowOpen: boolean
  /**
   * Allow-list patterns that are NOT on screen for this particular row — a conditionally-rendered
   * input, a closed section. Already normalised (`patternOf` form). Omit when everything the module
   * lists always renders.
   *
   * This is a contract with the row card's JSX: placement and rendering must read the same
   * condition, or a problem gets handed to an input nobody can see.
   */
  hidden?: ReadonlySet<string>
}

export interface InlineFieldSet {
  /** Does this column render a control that is on screen right now? */
  isMounted(field: string, visibility: RowVisibility): boolean
}

/** Build a module's allow-list once, from the patterns its row card actually renders. */
export function inlineFields(patterns: Iterable<string>): InlineFieldSet {
  const allowed: ReadonlySet<string> = new Set(patterns)
  return {
    isMounted(field, visibility) {
      if (!visibility.rowOpen) return false
      const pattern = patternOf(field)
      if (!allowed.has(pattern)) return false
      return !visibility.hidden?.has(pattern)
    },
  }
}

export interface RowIssuePartition<T> {
  /** Absolute RHF path (`rows.3.branch`) → the issues to render under that control. */
  byField: Map<string, T[]>
  /** Everything with no control to sit under, or on a row that is not open. */
  orphans: T[]
}

/**
 * Split one row's issues into what goes under an input and what stays in the banner.
 *
 * Nothing is ever dropped: an unrecognised field degrades to the banner rather than vanishing, so a
 * new validator rule is visible before anyone remembers to add it to the allow-list.
 */
export function partitionRowIssues<T extends { field?: string }>(
  rowIndex: number,
  issues: T[],
  inline: InlineFieldSet,
  visibility: RowVisibility
): RowIssuePartition<T> {
  const byField = new Map<string, T[]>()
  const orphans: T[] = []

  for (const item of issues) {
    if (!item.field || !inline.isMounted(item.field, visibility)) {
      orphans.push(item)
      continue
    }
    const absolute = `rows.${rowIndex}.${item.field}`
    const existing = byField.get(absolute)
    if (existing) existing.push(item)
    else byField.set(absolute, [item])
  }

  return { byField, orphans }
}
