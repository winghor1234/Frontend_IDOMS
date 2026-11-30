import { AlertTriangle, CheckCircle2, OctagonPause } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/shared/components/ui/alert'
import { Badge } from '@/shared/components/ui/badge'

import type { ImportResult, ImportResultItem } from './types'
import { NOT_ATTEMPTED_CODE } from './useChunkedCommit'

export type ExcelImportResultProps = {
  result: ImportResult
  /**
   * Render a row's sentence in the operator's language.
   *
   * Defaults to the backend's English `message`, so every importer that does not pass this renders
   * exactly what it rendered before this existed. An importer whose backend sends a `code` passes
   * `shared/import/review`'s `resolveServerMessage` here.
   */
  resolveMessage?: (item: ImportResultItem) => string
}

/** Post-commit summary: created / updated / failed counts + the list of rows that could not import. */
export function ExcelImportResult({
  result,
  resolveMessage,
}: ExcelImportResultProps) {
  const { t } = useTranslation()
  const sentence = (item: ImportResultItem): string =>
    resolveMessage?.(item) ?? item.message ?? ''
  // Defensive: never let a malformed/partial payload white-screen the host route.
  const items = result.items ?? []
  // Rows a stopped run never sent are FAILED items too (so downloads and retries carry them),
  // but they are one fact — "rows 52–300 were not sent" — not 249 identical failure lines.
  const notAttemptedRows = items.filter(
    (item) => item.status === 'FAILED' && item.code === NOT_ATTEMPTED_CODE
  )
  const failedRows = items.filter(
    (item) => item.status === 'FAILED' && item.code !== NOT_ATTEMPTED_CODE
  )
  // Rows that imported (CREATED/UPDATED) but carry a message — e.g. an image_url that failed to
  // download. Non-fatal, so they are surfaced as warnings rather than failures.
  const warningRows = items.filter(
    (item) =>
      (item.status === 'CREATED' || item.status === 'UPDATED') && !!item.message
  )
  const allFailed =
    result.total > 0 && result.created_count === 0 && result.updated_count === 0
  // A run that never reached the end of the file (Stop pressed, or repeated errors) must not
  // read as "Import complete" — say what was written and how many rows were never sent.
  const stopped = Boolean(result.stopped)
  const notAttempted = result.not_attempted_count ?? notAttemptedRows.length
  const rowNumbers = notAttemptedRows.map((row) => row.row_number)
  // The server's own count, minus the rows the client folded in — so a result straight from
  // the server still shows exactly the number it sent.
  const failedCount = Math.max(0, result.failed_count - notAttemptedRows.length)

  return (
    <div className="space-y-4">
      <Alert variant={allFailed && !stopped ? 'destructive' : 'default'}>
        {stopped ? (
          <OctagonPause aria-hidden />
        ) : allFailed ? (
          <AlertTriangle aria-hidden />
        ) : (
          <CheckCircle2 aria-hidden />
        )}
        <AlertTitle>
          {stopped ? t('import.result.stoppedTitle') : t('import.result.title')}
        </AlertTitle>
        <AlertDescription>
          {stopped
            ? t('import.result.stoppedDescription', {
                imported: result.created_count + result.updated_count,
                count: notAttempted,
              })
            : allFailed
              ? t('import.result.allFailed')
              : t('import.result.description')}
        </AlertDescription>
      </Alert>

      <div className="flex flex-wrap gap-2">
        <Badge variant="success" size="lg">
          {t('import.summary.created', { count: result.created_count })}
        </Badge>
        <Badge variant="info" size="lg">
          {t('import.summary.updated', { count: result.updated_count })}
        </Badge>
        <Badge variant={failedCount > 0 ? 'destructive' : 'muted'} size="lg">
          {t('import.summary.failed', { count: failedCount })}
        </Badge>
        {notAttempted > 0 ? (
          <Badge variant="warning" size="lg">
            {t('import.summary.notAttempted', { count: notAttempted })}
          </Badge>
        ) : null}
      </div>

      {failedRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{t('import.result.failedRows')}</p>
          <ul className="space-y-1 rounded-md border bg-muted/20 p-3 text-sm">
            {failedRows.map((row) => (
              <li key={row.row_number} className="flex gap-2">
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {t('import.preview.rowColumn')} {row.row_number}
                </span>
                <span className="text-muted-foreground">— {sentence(row)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {notAttemptedRows.length > 0 && (
        <p className="rounded-md border bg-muted/20 px-3 py-2 text-muted-foreground text-sm">
          {t('import.result.notAttemptedRows', {
            from: Math.min(...rowNumbers),
            to: Math.max(...rowNumbers),
          })}
        </p>
      )}

      {warningRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">
            {t('import.result.warnings', 'Imported with warnings')}
          </p>
          <ul className="space-y-1 rounded-md border border-amber-300/60 bg-amber-50/60 p-3 text-sm dark:border-amber-800/60 dark:bg-amber-950/20">
            {warningRows.map((row) => (
              <li key={row.row_number} className="flex gap-2">
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {t('import.preview.rowColumn')} {row.row_number}
                </span>
                <span className="text-muted-foreground">— {sentence(row)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
