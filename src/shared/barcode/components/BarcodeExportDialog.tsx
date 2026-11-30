import { Package, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

import { useBarcodeExport } from '../hooks/use-barcode-export'
import { useBarcodeLabelConfig } from '../hooks/use-barcode-label-config'
import type { BarcodeDomainSpec } from '../model/domain-spec'
import type { BarcodeLabelData, BarcodeLabelSkipReason } from '../types'
import { BarcodeExportConfigColumn } from './BarcodeExportConfigColumn'
import {
  BarcodeExportStatusCard,
  type ResolvedLabelSkip,
} from './BarcodeExportStatusCard'
import { BarcodeLabelPreview } from './BarcodeLabelPreview'

export interface BarcodeExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * Already adapted by the caller's own module adapter — every currency decision has happened
   * before this point, which is why `price` arrives as a pre-formatted string.
   *
   * MUST be referentially stable across renders: `useMemo` it in the caller. `useLabelPreview`
   * keys its debounced render effect on the previewed element, so a fresh array of fresh
   * objects on every render re-arms a 150 ms canvas render in a loop.
   */
  labels: BarcodeLabelData[]
  spec: BarcodeDomainSpec
}

const SKIP_REASON_KEY: Record<BarcodeLabelSkipReason, string> = {
  'no-barcode': 'barcodeExport.skippedReason.noBarcode',
  invalid: 'barcodeExport.skippedReason.invalid',
  'too-small': 'barcodeExport.skippedReason.tooSmall',
  'encode-failed': 'barcodeExport.skippedReason.encodeFailed',
}

/**
 * The barcode-label export config dialog — bulk mode (`labels.length > 1`, from a list page's
 * selection) and single-item "Customize…" mode (from a detail-page split button) share this
 * one component. Single mode just hides the batch-only status card and swaps the footer CTA.
 *
 * Domain-agnostic: everything module-specific arrives through `spec` (copy keys, storage key,
 * supported fields, archive name), and the rows themselves arrive pre-adapted as
 * `BarcodeLabelData`. Adopting a new module means writing an adapter and a spec, not a dialog.
 */
export function BarcodeExportDialog({
  open,
  onOpenChange,
  labels,
  spec,
}: BarcodeExportDialogProps) {
  const { t } = useTranslation()
  const { config, update, reset } = useBarcodeLabelConfig(spec)
  const [previewIndex, setPreviewIndex] = useState(0)
  const { busy, progress, result, generateZip, downloadSingle } =
    useBarcodeExport(labels, config, open, spec)

  const singleMode = labels.length <= 1

  useEffect(() => {
    if (!open) setPreviewIndex(0)
  }, [open])

  const previewData =
    labels[Math.min(previewIndex, Math.max(labels.length - 1, 0))] ?? null

  const missingCount = useMemo(
    () => labels.filter((l) => !l.barcode || l.barcode.trim() === '').length,
    [labels]
  )

  const resolvedSkipped: ResolvedLabelSkip[] | null = useMemo(() => {
    if (!result) return null
    const byId = new Map(labels.map((l) => [l.id, l]))
    return result.skipped.map((s) => ({
      id: s.id,
      label: byId.get(s.id)?.name ?? s.id,
      reasonKey: s.detailKey ?? SKIP_REASON_KEY[s.reason],
    }))
  }, [result, labels])

  const handleGenerate = () =>
    void (singleMode ? downloadSingle() : generateZip())

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {t(spec.copy.dialogTitle, { count: labels.length })}
          </DialogTitle>
          <DialogDescription>
            {t(spec.copy.dialogSubtitle, { count: labels.length })}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
          <BarcodeExportConfigColumn
            config={config}
            onChange={update}
            previewData={previewData}
            spec={spec}
            busy={busy}
          />

          <div className="space-y-4 lg:sticky lg:top-4">
            <BarcodeLabelPreview
              data={previewData}
              config={config}
              index={previewIndex}
              total={labels.length}
              onPrev={() => setPreviewIndex((i) => Math.max(0, i - 1))}
              onNext={() =>
                setPreviewIndex((i) => Math.min(labels.length - 1, i + 1))
              }
            />
            {!singleMode ? (
              <BarcodeExportStatusCard
                selectedCount={labels.length}
                missingCount={missingCount}
                busy={busy}
                progress={progress}
                skipped={resolvedSkipped}
              />
            ) : null}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={busy}
          >
            <RotateCcw className="mr-2 size-4" />
            {t('barcodeExport.resetDefaults')}
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              {t('barcodeExport.close')}
            </Button>
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={busy || labels.length === 0}
            >
              <Package className="mr-2 size-4" />
              {singleMode
                ? t('barcodeExport.downloadPng')
                : t('barcodeExport.generateZip')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
