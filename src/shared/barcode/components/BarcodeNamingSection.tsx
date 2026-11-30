import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import {
  DEFAULT_FILENAME_PATTERN,
  FILENAME_TOKENS,
  resolveFilenamePattern,
} from '../label-filename'
import type { BarcodeLabelConfig, BarcodeLabelData } from '../types'

interface Props {
  config: BarcodeLabelConfig
  onChange: (next: BarcodeLabelConfig) => void
  previewData: BarcodeLabelData | null
  disabled?: boolean
}

export function BarcodeNamingSection({
  config,
  onChange,
  previewData,
  disabled,
}: Props) {
  const { t } = useTranslation()

  const insertToken = (token: string) => {
    onChange({
      ...config,
      filenamePattern: `${config.filenamePattern}{${token}}`,
    })
  }

  const previewName = previewData
    ? resolveFilenamePattern(
        config.filenamePattern,
        {
          sku: previewData.sku,
          barcode: previewData.barcode,
          item_name: previewData.name,
          category: previewData.category,
          date: new Date().toISOString().slice(0, 10),
          index: 1,
        },
        previewData.id
      )
    : ''

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-muted-foreground text-xs uppercase tracking-wide">
          {t('barcodeExport.filenamePattern')}
        </p>
        <Input
          value={config.filenamePattern}
          onChange={(e) =>
            onChange({ ...config, filenamePattern: e.target.value })
          }
          disabled={disabled}
          className="font-mono text-sm"
        />
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground text-xs">
            {t('barcodeExport.filenameTokenLegend')}:
          </span>
          {FILENAME_TOKENS.map((token) => (
            <button
              key={token}
              type="button"
              disabled={disabled}
              onClick={() => insertToken(token)}
              className="rounded border bg-muted/50 px-1.5 py-0.5 font-mono text-xs hover:bg-muted disabled:opacity-50"
            >
              +{'{'}
              {token}
              {'}'}
            </button>
          ))}
        </div>
        {previewData ? (
          <p className="mt-2 truncate text-muted-foreground text-xs">
            {t('barcodeExport.filenamePreview', { filename: previewName })}
          </p>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-1 h-auto p-0 text-xs"
          disabled={
            disabled || config.filenamePattern === DEFAULT_FILENAME_PATTERN
          }
          onClick={() =>
            onChange({ ...config, filenamePattern: DEFAULT_FILENAME_PATTERN })
          }
        >
          {t('barcodeExport.resetPattern')}
        </Button>
      </div>

      <label
        htmlFor="barcode-fallback"
        className="flex cursor-pointer items-start justify-between gap-3 rounded-md border p-2.5"
      >
        <span className="min-w-0">
          <span className="block font-medium text-sm">
            {t('barcodeExport.fallbackToggle')}
          </span>
          <span className="block text-muted-foreground text-xs">
            {t('barcodeExport.fallbackHint')}
          </span>
        </span>
        <Switch
          id="barcode-fallback"
          checked={config.fallbackToCode128}
          onCheckedChange={(v) => onChange({ ...config, fallbackToCode128: v })}
          disabled={disabled}
        />
      </label>
    </div>
  )
}
