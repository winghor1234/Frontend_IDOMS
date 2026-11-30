import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { downloadBlob } from '@/core/utils/download'
import { createZip } from '@/shared/utils/zip'

import { type BuildLabelsResult, buildBarcodeLabels } from '../lib/build-labels'
import { barcodeLabelsCsv } from '../lib/labels-csv'
import type { BarcodeDomainSpec } from '../model/domain-spec'
import type { BarcodeLabelConfig, BarcodeLabelData } from '../types'

/**
 * Bulk-export orchestration: `busy`/`progress`/`result` plus a `builtFor` cache key, reset when
 * the dialog closes. Unlike a network-bound export, which would fan work out with a concurrency
 * limit, this one is synchronous canvas rendering, so `buildBarcodeLabels` yields internally
 * instead (see its own comment).
 *
 * The cache key is built from the config plus the label IDS, so an unstable `labels` array
 * identity is survivable HERE (unlike in `useLabelPreview`). The trade-off is that a rebuild is
 * not triggered by label CONTENT changing under a stable set of ids — an org currency switch
 * mid-dialog would reuse the stale build.
 */
export function useBarcodeExport(
  labels: BarcodeLabelData[],
  config: BarcodeLabelConfig,
  open: boolean,
  spec: BarcodeDomainSpec
) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [result, setResult] = useState<BuildLabelsResult | null>(null)
  const builtFor = useRef<string | null>(null)

  useEffect(() => {
    if (open) return
    setResult(null)
    setProgress({ done: 0, total: 0 })
    builtFor.current = null
  }, [open])

  const ensureResult =
    useCallback(async (): Promise<BuildLabelsResult | null> => {
      const key = `${JSON.stringify(config)}:${labels.map((l) => l.id).join(',')}`
      if (result && builtFor.current === key) return result

      setBusy(true)
      setProgress({ done: 0, total: labels.length })
      try {
        const next = await buildBarcodeLabels({
          labels,
          config,
          onProgress: (done, total) => setProgress({ done, total }),
        })
        builtFor.current = key
        setResult(next)
        return next
      } catch {
        toast.error(t(spec.copy.downloadFailed))
        return null
      } finally {
        setBusy(false)
      }
    }, [config, labels, result, spec, t])

  const csvHeaders = useCallback(
    () => ({
      name: t('barcodeExport.csv.name'),
      sku: t('barcodeExport.csv.sku'),
      barcode: t('barcodeExport.csv.barcode'),
      category: t('barcodeExport.csv.category'),
      unit: t('barcodeExport.csv.unit'),
      price: t('barcodeExport.csv.price'),
      branch: t('barcodeExport.csv.branch'),
      file: t('barcodeExport.csv.file'),
      symbology: t('barcodeExport.csv.symbology'),
      downgraded: t('barcodeExport.csv.downgraded'),
    }),
    [t]
  )

  const generateZip = useCallback(async () => {
    const built = await ensureResult()
    if (!built) return
    if (built.ready.length === 0) {
      toast.error(t(spec.copy.nothingSelected))
      return
    }
    const today = new Date().toISOString().slice(0, 10)
    const zip = createZip([
      ...built.ready.map((label) => ({
        name: `labels/${label.fileName}`,
        data: label.bytes,
      })),
      {
        name: 'labels.csv',
        data: new TextEncoder().encode(
          barcodeLabelsCsv(labels, built.ready, csvHeaders())
        ),
      },
    ])
    downloadBlob(`${spec.archiveNamePrefix}-${today}.zip`, zip)
  }, [ensureResult, labels, csvHeaders, spec, t])

  const downloadSingle = useCallback(async () => {
    const built = await ensureResult()
    const label = built?.ready[0]
    if (!label) {
      toast.error(t(spec.copy.downloadFailed))
      return
    }
    // `Uint8Array<ArrayBufferLike>` (from `Blob#arrayBuffer()` in `build-labels.ts`) doesn't
    // structurally satisfy `BlobPart` under this lib's stricter typed-array generics — same cast
    // `src/shared/import/template.ts` uses for the same reason.
    downloadBlob(
      label.fileName,
      new Blob([label.bytes as unknown as BlobPart], { type: 'image/png' })
    )
  }, [ensureResult, spec, t])

  return { busy, progress, result, generateZip, downloadSingle } as const
}
