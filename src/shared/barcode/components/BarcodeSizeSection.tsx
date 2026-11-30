import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { NumberInput } from '@/shared/components/ui/number-Input'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import {
  BARCODE_LABEL_DPI_OPTIONS,
  BARCODE_LABEL_SIZE_PRESETS,
  CUSTOM_SIZE_BOUNDS_MM,
} from '../label-sizes'
import { SYMBOLOGY_DISPLAY_NAME } from '../symbology-labels'
import type { BarcodeLabelConfig } from '../types'

const RENDERABLE_SYMBOLOGIES = Object.keys(SYMBOLOGY_DISPLAY_NAME) as Array<
  keyof typeof SYMBOLOGY_DISPLAY_NAME
>

interface Props {
  config: BarcodeLabelConfig
  onChange: (next: BarcodeLabelConfig) => void
  disabled?: boolean
}

export function BarcodeSizeSection({ config, onChange, disabled }: Props) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-muted-foreground text-xs uppercase tracking-wide">
          {t('barcodeExport.presetFormats')}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {BARCODE_LABEL_SIZE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...config, size: preset.id })}
              className={cn(
                'rounded-md border p-2.5 text-left text-sm transition-colors disabled:opacity-50',
                config.size === preset.id
                  ? 'border-primary bg-primary/5'
                  : 'hover:bg-muted/50'
              )}
            >
              <div className="font-medium">
                {t('barcodeExport.size', {
                  w: preset.widthMm,
                  h: preset.heightMm,
                })}
              </div>
              <div className="text-muted-foreground text-xs">
                {t(`barcodeExport.sizeHint.${preset.id}`)}
              </div>
            </button>
          ))}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...config, size: 'CUSTOM' })}
            className={cn(
              'rounded-md border p-2.5 text-left text-sm transition-colors disabled:opacity-50',
              config.size === 'CUSTOM'
                ? 'border-primary bg-primary/5'
                : 'hover:bg-muted/50'
            )}
          >
            <div className="font-medium">
              {t('barcodeExport.sizeHint.CUSTOM')}
            </div>
          </button>
        </div>
      </div>

      {config.size === 'CUSTOM' ? (
        <div>
          <p className="mb-2 text-muted-foreground text-xs uppercase tracking-wide">
            {t('barcodeExport.customDimensions')}
          </p>
          <div className="flex items-center gap-3">
            <NumberInput
              value={config.customWidthMm}
              onChange={(v) => onChange({ ...config, customWidthMm: v })}
              min={CUSTOM_SIZE_BOUNDS_MM.min}
              max={CUSTOM_SIZE_BOUNDS_MM.max}
              disabled={disabled}
              hideSteppers
              prefix={
                <span className="text-muted-foreground text-xs">
                  {t('barcodeExport.width')}
                </span>
              }
            />
            <NumberInput
              value={config.customHeightMm}
              onChange={(v) => onChange({ ...config, customHeightMm: v })}
              min={CUSTOM_SIZE_BOUNDS_MM.min}
              max={CUSTOM_SIZE_BOUNDS_MM.max}
              disabled={disabled}
              hideSteppers
              prefix={
                <span className="text-muted-foreground text-xs">
                  {t('barcodeExport.height')}
                </span>
              }
            />
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1.5 text-muted-foreground text-xs uppercase tracking-wide">
            {t('barcodeExport.dpi')}
          </p>
          <Select
            value={String(config.dpi)}
            onValueChange={(v) =>
              onChange({
                ...config,
                dpi: Number(v) as BarcodeLabelConfig['dpi'],
              })
            }
            disabled={disabled}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BARCODE_LABEL_DPI_OPTIONS.map((dpi) => (
                <SelectItem key={dpi} value={String(dpi)}>
                  {dpi} DPI
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <p className="mb-1.5 text-muted-foreground text-xs uppercase tracking-wide">
            {t('barcodeExport.symbology')}
          </p>
          <Select
            value={config.symbology}
            onValueChange={(v) =>
              onChange({
                ...config,
                symbology: v as BarcodeLabelConfig['symbology'],
              })
            }
            disabled={disabled}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AUTO">
                {t('barcodeExport.symbologyAuto')}
              </SelectItem>
              {RENDERABLE_SYMBOLOGIES.map((sym) => (
                <SelectItem key={sym} value={sym}>
                  {SYMBOLOGY_DISPLAY_NAME[sym]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-muted-foreground text-xs uppercase tracking-wide">
          {t('barcodeExport.background')}
        </p>
        <RadioGroup
          value={config.background}
          onValueChange={(v) =>
            onChange({
              ...config,
              background: v as BarcodeLabelConfig['background'],
            })
          }
          className="flex items-center gap-4"
        >
          <label
            htmlFor="bg-white"
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <RadioGroupItem id="bg-white" value="white" disabled={disabled} />
            {t('barcodeExport.backgroundWhite')}
          </label>
          <label
            htmlFor="bg-transparent"
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <RadioGroupItem
              id="bg-transparent"
              value="transparent"
              disabled={disabled}
            />
            {t('barcodeExport.backgroundTransparent')}
          </label>
        </RadioGroup>
      </div>
    </div>
  )
}
