import { Loader2 } from 'lucide-react'
import type * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'

export interface ImportReviewFooterProps {
  validCount: number
  skippedCount: number
  isSubmitting: boolean
  onReset: () => void
  /**
   * The reassurance line, shown when nothing is being skipped. The one genuinely per-module slot —
   * everything else here is the same sentence in every importer.
   */
  note?: React.ReactNode
}

/**
 * The submit bar — the surface that makes partial import legible.
 *
 * The button counts the rows that WILL import ("Import 297 rows"), and the line beside it says how
 * many are being left behind. That pairing is the whole promise: broken rows do not hold the good
 * ones hostage, and nothing is skipped silently.
 *
 * The four strings live in the shared chrome bundle rather than being prefixed per module. They were
 * already duplicated word-for-word between menus and products under different names; writing them a
 * third, fourth and fifth time would be sixty translated strings for zero variation.
 */
export function ImportReviewFooter({
  validCount,
  skippedCount,
  isSubmitting,
  onReset,
  note,
}: ImportReviewFooterProps) {
  const { t } = useTranslation()

  return (
    <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 py-3 backdrop-blur">
      <div className="text-sm">
        {skippedCount > 0 ? (
          <span className="text-destructive">
            {t('import.footer.skippedNotice', { count: skippedCount })}
          </span>
        ) : (
          <span className="text-muted-foreground">{note}</span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onReset}
          disabled={isSubmitting}
        >
          {t('import.footer.uploadDifferent')}
        </Button>
        <Button type="submit" disabled={validCount === 0 || isSubmitting}>
          {isSubmitting && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          )}
          {validCount === 0
            ? t('import.footer.nothingValid')
            : t('import.footer.importValid', { count: validCount })}
        </Button>
      </div>
    </div>
  )
}
