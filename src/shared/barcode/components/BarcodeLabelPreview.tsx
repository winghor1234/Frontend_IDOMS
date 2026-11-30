import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { useLabelPreview } from '../hooks/use-label-preview'
import { resolveLabelSizeMm } from '../label-sizes'
import type { BarcodeLabelConfig, BarcodeLabelData } from '../types'

interface Props {
  data: BarcodeLabelData | null
  config: BarcodeLabelConfig
  index: number
  total: number
  onPrev: () => void
  onNext: () => void
}

/** Renders at 300dpi regardless of the export DPI (see `useLabelPreview`) and always on a white
 * background, even when `config.background === 'transparent'` — paper is paper; the setting
 * only changes what the exported PNG's alpha channel does, not how the operator previews it. */
export function BarcodeLabelPreview({
  data,
  config,
  index,
  total,
  onPrev,
  onNext,
}: Props) {
  const { t } = useTranslation()
  const { dataUrl, failed } = useLabelPreview(data, config)
  const { widthMm, heightMm } = resolveLabelSizeMm(
    config.size,
    config.customWidthMm,
    config.customHeightMm
  )

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">
          {t('barcodeExport.previewTitle')}
        </h3>
        {total > 1 ? (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              disabled={index <= 0}
              onClick={onPrev}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-muted-foreground text-xs tabular-nums">
              {t('barcodeExport.previewItemOf', { current: index + 1, total })}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              disabled={index >= total - 1}
              onClick={onNext}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-center rounded-md bg-muted/30 p-6">
        {!data ? (
          <p className="text-muted-foreground text-sm">
            {t('barcodeExport.previewEmpty')}
          </p>
        ) : (
          <div
            className="flex w-full max-w-[280px] items-center justify-center overflow-hidden rounded border bg-white shadow-sm"
            style={{ aspectRatio: `${widthMm} / ${heightMm}` }}
          >
            {dataUrl && !failed ? (
              <img
                src={dataUrl}
                alt=""
                className="h-full w-full object-contain"
              />
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
