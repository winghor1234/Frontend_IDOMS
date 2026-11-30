import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import {
  ExcelImportResult,
  type ImportResult,
  type ImportResultItem,
} from '@/shared/import'

export interface ImportResultStepProps {
  result: ImportResult
  failedCount: number
  onDownloadFailed: () => void
  onFixRemaining: () => void
  onImportAnother: () => void
  onDone: () => void
  /** Translate a row's sentence — see `ExcelImportResult`. */
  resolveMessage?: (item: ImportResultItem) => string
}

/**
 * The result step, plus the two things that close the fix-and-retry loop.
 *
 * A per-row failure list alone leaves the operator hand-hunting row numbers in their own 300-row
 * file, which is where people abandon bulk import. So: **Fix the failed rows** re-enters the editor
 * with only those rows (no re-upload at all), and **Download the rows that failed** hands back a
 * spreadsheet in the same shape for the ones they would rather fix in Excel.
 */
export function ImportResultStep({
  result,
  failedCount,
  onDownloadFailed,
  onFixRemaining,
  onImportAnother,
  onDone,
  resolveMessage,
}: ImportResultStepProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      <ExcelImportResult result={result} resolveMessage={resolveMessage} />

      {failedCount > 0 && (
        <div className="space-y-2 rounded-lg border bg-muted/20 p-4">
          <p className="font-medium text-sm">
            {t('import.result.fixRemaining')}
          </p>
          <p className="text-muted-foreground text-sm">
            {t('import.result.downloadFailedHint')}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" size="sm" onClick={onFixRemaining}>
              {t('import.result.fixRemaining')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onDownloadFailed}
            >
              <Download className="mr-2 h-4 w-4" aria-hidden />
              {t('import.result.downloadFailed')}
            </Button>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onImportAnother}>
          {t('import.actions.importAnother')}
        </Button>
        <Button onClick={onDone}>{t('import.actions.done')}</Button>
      </div>
    </div>
  )
}
