import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { Progress } from '@/shared/components/ui/progress'

import type { ChunkedCommitState } from './useChunkedCommit'

export interface ExcelImportProgressProps {
  state: ChunkedCommitState
  onCancel: () => void
}

/**
 * Live progress for a chunked commit.
 *
 * The counts are per ROW, not per chunk: an operator watching "3 of 12" has no idea whether that is
 * nearly done, while "75 of 300" is immediately legible. The cancel copy has to say that committed
 * rows stay committed — the import is not a transaction, and offering a cancel that reads like a
 * rollback would be a lie.
 */
export function ExcelImportProgress({
  state,
  onCancel,
}: ExcelImportProgressProps) {
  const { t } = useTranslation()
  const percent =
    state.total > 0 ? Math.round((state.done / state.total) * 100) : 0

  return (
    <div className="space-y-4 py-6">
      <div className="flex items-center gap-3">
        <Loader2
          className="h-5 w-5 animate-spin text-muted-foreground"
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm">
            {t('import.progress.importing', {
              done: state.done,
              total: state.total,
            })}
          </p>
          <p className="text-muted-foreground text-xs">
            {t('import.progress.keepOpen')}
          </p>
        </div>
        <span className="shrink-0 text-muted-foreground text-sm tabular-nums">
          {percent}%
        </span>
      </div>

      <Progress
        value={percent}
        aria-label={t('import.progress.importing', {
          done: state.done,
          total: state.total,
        })}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs">
          {t('import.progress.tally', {
            created: state.created,
            updated: state.updated,
            failed: state.failed,
          })}
        </p>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          {t('import.progress.stop')}
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">
        {t('import.progress.stopHint')}
      </p>
    </div>
  )
}
