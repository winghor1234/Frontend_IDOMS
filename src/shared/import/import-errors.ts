import type { TFunction } from 'i18next'

/**
 * Translatable import problems.
 *
 * A parser that throws hardcoded English (`'The file could not be read as an .xlsx spreadsheet'`)
 * straight into a toast leaves a Lao operator at an English wall at the exact moment they need
 * help. An importer here raises a CODE plus its interpolation params instead, and the UI resolves
 * it through i18n — which also means a message can name the cell it is talking about.
 *
 * Codes resolve to `import.errors.<code>`; every one must exist in every locale bundle. The
 * `import-errors.test.ts` coverage test iterates {@link IMPORT_ISSUE_CODES} and fails if one drifts.
 */

export const IMPORT_ISSUE_CODES = [
  // File-level — the parse could not proceed at all.
  'unreadableFile',
  'noSheet',
  'noRows',
  'noHeaderRow',
  'tooManyRows',
  'unknownColumns',
  // Row-level — the row is understood but unusable.
  'missingName',
  'replaceWithSkippedRows',
  'badNumber',
  'groupedNumber',
  'badBoolean',
  'badChoice',
  'duplicateKey',
] as const

export type ImportIssueCode = (typeof IMPORT_ISSUE_CODES)[number]

/** A problem, ready to be rendered in whatever language the operator is using. */
export interface ImportIssue {
  code: ImportIssueCode
  /** Interpolation values for the message — `{{sheet}}`, `{{row}}`, `{{value}}`, `{{max}}`. */
  params?: Record<string, string | number>
  /**
   * Which field on the row it concerns, when it is field-specific. Used to highlight the input in
   * the review grid, so the operator is taken to the cell rather than told a row number.
   */
  field?: string
}

export const issue = (
  code: ImportIssueCode,
  params?: ImportIssue['params'],
  field?: string
): ImportIssue => ({ code, params, field })

/**
 * A parse failure that carries a translatable issue.
 *
 * Extends `Error` so an unwary `catch` still gets something sensible, but callers should read
 * `.issue` and run it through {@link resolveIssue} rather than showing `.message`.
 */
export class ImportParseError extends Error {
  readonly issue: ImportIssue

  constructor(issue: ImportIssue) {
    super(`import.errors.${issue.code}`)
    this.name = 'ImportParseError'
    this.issue = issue
  }
}

export const parseError = (
  code: ImportIssueCode,
  params?: ImportIssue['params']
): ImportParseError => new ImportParseError(issue(code, params))

/**
 * One row a parser could not use and LEFT OUT of the payload, with the reason.
 *
 * The counterpart to {@link ImportParseError} for problems that belong to a single row. A child
 * row naming a parent this file does not contain is unusable — but it is unusable ON ITS OWN, and
 * throwing rejects the other nine hundred rows with it. A workbook refused at the dropzone over the
 * first bad line, with a toast naming one line number, means fixing the file takes one
 * upload-and-read-the-toast cycle per bad row.
 *
 * So a row-level problem is COLLECTED instead: the row is left out, and every one is reported
 * together, in the operator's language, on the step where they decide whether to go on. What stays
 * a throw is a problem with the FILE — unreadable, no header row, a sheet over its row cap — where
 * there is nothing to go on with.
 */
export interface SkippedRow {
  /** The worksheet's name, as the operator sees it on the tab. */
  sheet: string
  /** The line on that worksheet, 1-based, header included — the number Excel shows. */
  row: number
  /** Why, as a translatable issue. Rendered with {@link resolveIssue}. */
  issue: ImportIssue
}

/**
 * Record a skipped row on a collector.
 *
 * `params` carries `sheet` and `row` as well, so the SAME message a throw used to produce still
 * renders — `{{sheet}} row {{row}}: <problem>.` — and no locale bundle changes.
 */
export const skipRow = (
  skipped: SkippedRow[],
  sheet: string,
  row: number,
  code: ImportIssueCode,
  params?: ImportIssue['params']
): void => {
  skipped.push({
    sheet,
    row,
    issue: issue(code, { sheet, row, ...(params ?? {}) }),
  })
}

/** Render an issue in the operator's language. */
export function resolveIssue(t: TFunction, item: ImportIssue): string {
  return t(`import.errors.${item.code}`, item.params ?? {})
}

/**
 * Turn any thrown value into a displayable string.
 *
 * A backend message arrives already-composed and in English — there is no i18n on the server — so
 * it is shown as-is rather than mangled; only OUR parse errors get translated.
 */
export function resolveThrown(t: TFunction, err: unknown): string {
  if (err instanceof ImportParseError) return resolveIssue(t, err.issue)
  if (err instanceof Error && err.message) return err.message
  return t('import.errors.unreadableFile')
}
