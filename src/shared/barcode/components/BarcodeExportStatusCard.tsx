import { useTranslation } from 'react-i18next'

import { Progress } from '@/shared/components/ui/progress'

export interface ResolvedLabelSkip {
  id: string
  /** The item's own name/ID, resolved by the caller — this component stays decoupled from any
   * one domain's item type. */
  label: string
  /** i18n key: either a `barcodeExport.skippedReason.*` key or a `barcode.invalid.*` key from
   * `validateBarcode`'s own contract. */
  reasonKey: string
}

interface Props {
  selectedCount: number
  missingCount: number
  busy: boolean
  progress: { done: number; total: number }
  skipped: ResolvedLabelSkip[] | null
}

/** Before/during/after status for the bulk export: a selection summary, a progress bar while
 * `buildBarcodeLabels` runs, and — once it's done — which items it had to leave out and why.
 * `missingCount` is a cheap pre-scan (`!item.barcode`), computed by the caller before any
 * rendering starts; it can undercount what ends up skipped (an invalid value, one that can't
 * fit its symbology) since those only surface once the run actually happens. */
export function BarcodeExportStatusCard({
  selectedCount,
  missingCount,
  busy,
  progress,
  skipped,
}: Props) {
  const { t } = useTranslation()
  const readyCount = Math.max(0, selectedCount - missingCount)
  const percent = progress.total
    ? Math.round((progress.done / progress.total) * 100)
    : 0

  return (
    <div className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-medium">
          {t('barcodeExport.statusSelected', { count: selectedCount })}
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">
          {t('barcodeExport.statusReady', { count: readyCount })}
        </span>
        {missingCount > 0 ? (
          <>
            <span className="text-muted-foreground">·</span>
            <span className="text-amber-600 dark:text-amber-500">
              {t('barcodeExport.statusNoBarcode', { count: missingCount })}
            </span>
          </>
        ) : null}
      </div>

      {busy ? (
        <div className="space-y-1.5">
          <Progress value={percent} />
          <p className="text-muted-foreground text-xs">
            {t('barcodeExport.preparing', {
              done: progress.done,
              total: progress.total,
            })}
          </p>
        </div>
      ) : null}

      {!busy && skipped && skipped.length > 0 ? (
        <div className="space-y-1 rounded-md bg-muted/30 p-2">
          <p className="font-medium text-xs">
            {t('barcodeExport.skippedTitle')}
          </p>
          <ul className="max-h-32 space-y-0.5 overflow-y-auto text-muted-foreground text-xs">
            {skipped.map((s) => (
              <li key={s.id} className="truncate">
                {s.label} — {t(s.reasonKey)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
