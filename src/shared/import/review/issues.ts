import type { TFunction } from 'i18next'

import type { ImportIssueCode } from '@/shared/import'

/**
 * The row-problem vocabulary for a review-grid importer.
 *
 * An issue carries a FULL i18n key rather than a code from `@/shared/import`'s closed
 * `IMPORT_ISSUE_CODES` union: the shared registry exists for PARSE failures — the file-level
 * problems every importer shares — while a module's row rules already have their sentences
 * translated in every locale under the module's own `import.*` bundle. Copying those into the
 * shared registry would leave two sources for one string, and the module's wording is better
 * anyway because it can name the column ("Role is required" rather than "“-1” is not a number").
 *
 * Parse failures still come from the shared registry — see {@link sharedIssue}, which lets one
 * `ReviewIssue[]` carry both vocabularies without the caller caring which is which.
 */
export interface ReviewIssue {
  /** Full i18n key, already namespaced. */
  key: string
  params?: Record<string, string | number>
  /**
   * The row-relative column this is about, dotted (`branches`, `items.0.name`). Omitted for a
   * row-level problem, which has no single input to sit under and belongs in the row banner.
   */
  field?: string
}

/**
 * Bind a module's validation namespace once, so its rules read as
 * `iss('branchRequired', 'branch')` rather than repeating the prefix at thirty call sites.
 *
 * `namespace` is the full dotted prefix INCLUDING the trailing group, e.g.
 * `'modules.categories.import.validation'`.
 */
export function moduleIssue(
  namespace: string
): (
  rule: string,
  field?: string,
  params?: ReviewIssue['params']
) => ReviewIssue {
  return (rule, field, params) => ({
    key: `${namespace}.${rule}`,
    params,
    field,
  })
}

/**
 * A problem from the shared parse registry, as a {@link ReviewIssue}.
 *
 * The bridge that lets a validator mix the two vocabularies in one array — a file-level code such as
 * `tooManyRows` alongside a module's own `nameRequired`.
 */
export const sharedIssue = (
  code: ImportIssueCode,
  params?: ReviewIssue['params'],
  field?: string
): ReviewIssue => ({ key: `import.errors.${code}`, params, field })

export const resolveReviewIssue = (t: TFunction, item: ReviewIssue): string =>
  t(item.key, item.params ?? {})

/**
 * The sentence shown under one control.
 *
 * Several rules can land on the same field — a missing name and a name that is too long both point
 * at `name` — so they are joined rather than one silently winning. Takes an already-bound `resolve`
 * so the same separator serves any issue type, including the ones menus and products already have.
 */
export const resolveFieldIssues = <T>(
  items: T[],
  resolve: (item: T) => string
): string => items.map(resolve).join(' · ')
