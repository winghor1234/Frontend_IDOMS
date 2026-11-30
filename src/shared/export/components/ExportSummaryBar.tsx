import { Download, FilterX, Loader2, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import type { WorkbookProgress } from '@/shared/export'

/** See `ExportEntitySection` for why every export page shares this one copy namespace. */
const k = (suffix: string) => `exportData.${suffix}`

export interface ExportSummaryBarProps {
  totalRows: number
  sheetCount: number
  activeFilters: number
  isBusy: boolean
  canExport: boolean
  /** Past the measured cell budget: slow and memory-hungry, but still allowed. */
  isHeavy: boolean
  /** Which sheet the workbook writer is on, while it is running. */
  writing: WorkbookProgress | null
  /** Entity names whose sheet is too large for its importer to read back. */
  notReimportable: string[]
  /** The importer's per-sheet cap, named in the warning so the target is concrete. */
  reimportMax: number
  onExport: () => void
  onReset: () => void
}

/**
 * The sticky footer: what you are about to download, and the button that downloads it. Shared
 * by every export page in the app.
 *
 * The row/sheet count is here rather than beside the button as an afterthought because it is the
 * last thing anyone checks before committing — "1,204 rows across 11 sheets" is how you notice
 * that a filter you set three sections ago is narrower than you meant.
 */
export function ExportSummaryBar({
  totalRows,
  sheetCount,
  activeFilters,
  isBusy,
  canExport,
  isHeavy,
  writing,
  notReimportable,
  reimportMax,
  onExport,
  onReset,
}: ExportSummaryBarProps) {
  const { t } = useTranslation()

  return (
    <div className="-mx-1 sticky bottom-0 flex flex-wrap items-center gap-3 border-border/60 border-t bg-background/95 px-1 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <p className="text-sm tabular-nums">
        {sheetCount === 0 ? (
          <span className="text-muted-foreground">
            {t(k('summary.nothing'))}
          </span>
        ) : (
          <>
            <span className="font-medium">
              {t(k('summary.rows'), { count: totalRows })}
            </span>{' '}
            <span className="text-muted-foreground">
              {t(k('summary.across'), { count: sheetCount })}
            </span>
          </>
        )}
      </p>

      {/* Said BEFORE the click, not after: the point is to set an expectation, not to explain a
          freeze that has already happened. Never disables Export — see EXPORT_WARN_CELLS. */}
      {isHeavy && !isBusy && (
        <p className="flex items-center gap-1.5 text-amber-600 text-xs dark:text-amber-500">
          <TriangleAlert aria-hidden className="size-3.5 shrink-0" />
          {t(k('summary.heavy'))}
        </p>
      )}

      {/* The page promises this file can be uploaded back. Above the importer's per-sheet cap
          that stops being true, and saying nothing would make the export the last honest step
          in a workflow the user is about to find out does not complete. */}
      {notReimportable.length > 0 && !isBusy && (
        <p className="flex items-center gap-1.5 text-amber-600 text-xs dark:text-amber-500">
          <TriangleAlert aria-hidden className="size-3.5 shrink-0" />
          {t(k('summary.noReimport'), {
            sheets: notReimportable.join(', '),
            max: reimportMax,
          })}
        </p>
      )}

      {writing && (
        <p className="text-muted-foreground text-xs tabular-nums">
          {t(k('summary.writing'), {
            sheet: writing.sheetName,
            index: writing.index + 1,
            total: writing.total,
          })}
        </p>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          disabled={activeFilters === 0}
        >
          <FilterX aria-hidden className="size-4" />
          {t(k('summary.reset'))}
          {activeFilters > 0 && (
            <span className="tabular-nums">({activeFilters})</span>
          )}
        </Button>

        <Button
          type="button"
          onClick={onExport}
          disabled={!canExport || isBusy}
        >
          {isBusy ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : (
            <Download aria-hidden className="size-4" />
          )}
          {isBusy ? t(k('summary.exporting')) : t(k('summary.export'))}
        </Button>
      </div>
    </div>
  )
}
