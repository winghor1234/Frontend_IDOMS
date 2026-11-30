import { AlertTriangle, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Alert, AlertDescription } from '@/shared/components/ui/alert'

import { resolveIssue, type SkippedRow } from '../import-errors'

/**
 * Child rows a module's parser could not use and left out, each with its own reason.
 *
 * `tone` distinguishes two different situations that render identically otherwise:
 *   - `'info'` (default) — the usual case. Nothing is wrong with the rest of the file; the row was
 *     an export the source data could no longer express (a record trashed after the file was
 *     written), or a child sheet naming a parent that genuinely is not on this sheet.
 *   - `'warning'` — a skipped child row means the review grid's `replaceWithSkippedRows` guard
 *     may be blocking a replace-style row elsewhere on the page, which is worth a harder visual
 *     note than "some rows were left out".
 *
 * The reason renders through `import.errors.*` — the same catalogue, in the same languages,
 * that produced these messages when a parser threw them as a toast instead of collecting them.
 */

/** How many rows the banner lists by line before summarising the rest. */
const SKIPPED_ROWS_SHOWN = 8

export interface SkippedRowsAlertProps {
  skippedRows: readonly SkippedRow[]
  tone?: 'info' | 'warning'
}

export function SkippedRowsAlert({
  skippedRows,
  tone = 'info',
}: SkippedRowsAlertProps) {
  const { t } = useTranslation()
  if (skippedRows.length === 0) return null
  const shown = skippedRows.slice(0, SKIPPED_ROWS_SHOWN)
  const Icon = tone === 'warning' ? AlertTriangle : Info
  return (
    <Alert variant={tone === 'warning' ? 'destructive' : undefined}>
      <Icon className="size-4" />
      <AlertDescription>
        <p>{t('import.skipped.rows', { count: skippedRows.length })}</p>
        <ul className="mt-1 list-disc pl-4">
          {shown.map((row) => (
            <li key={`${row.sheet}:${row.row}`}>
              {resolveIssue(t, row.issue)}
            </li>
          ))}
        </ul>
        {skippedRows.length > shown.length ? (
          <p className="mt-1">
            {t('import.skipped.more', {
              count: skippedRows.length - shown.length,
            })}
          </p>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}
