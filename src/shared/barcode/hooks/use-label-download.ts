import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { downloadDataUrl } from '@/core/utils/download'

import { resolveFilenamePattern } from '../label-filename'
import type { BarcodeDomainSpec } from '../model/domain-spec'
import { renderBarcodeLabel } from '../render-label'
import type { BarcodeLabelConfig, BarcodeLabelData } from '../types'

/**
 * One-shot single-label download: the detail page's main split-button action, each size preset
 * in its dropdown, and the row-menu shortcut all go through this. Renders with whatever config
 * is passed in — the caller decides whether that's the saved default or a preset override — and
 * never persists it, so a one-off size pick from the dropdown doesn't silently rewrite the
 * user's saved default.
 *
 * Note this path passes NO `index` to `resolveFilenamePattern`, so a pattern containing
 * `{index}` resolves it to nothing here while the bulk path fills in the 1-based position.
 * That asymmetry is deliberate: a lone file has no position within a batch.
 */
export function useLabelDownload(spec: BarcodeDomainSpec) {
  const { t } = useTranslation()
  const [pendingId, setPendingId] = useState<string | null>(null)

  const download = useCallback(
    async (data: BarcodeLabelData, config: BarcodeLabelConfig) => {
      if (!data.barcode || data.barcode.trim() === '') {
        toast.error(t(spec.copy.noBarcode))
        return
      }
      setPendingId(data.id)
      try {
        const rendered = await renderBarcodeLabel(data, config)
        if (rendered.symbology === null) throw new Error('no barcode value')
        const stem = resolveFilenamePattern(
          config.filenamePattern,
          {
            sku: data.sku,
            barcode: data.barcode,
            item_name: data.name,
            category: data.category,
            date: new Date().toISOString().slice(0, 10),
          },
          data.id
        )
        downloadDataUrl(`${stem}.png`, rendered.dataUrl)
        toast.success(t(spec.copy.downloadStarted))
      } catch {
        toast.error(t(spec.copy.downloadFailed))
      } finally {
        setPendingId(null)
      }
    },
    [spec, t]
  )

  return { download, pendingId } as const
}
