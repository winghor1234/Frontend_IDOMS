import {
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
  Undo2,
  ZoomIn,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Slider } from '@/shared/components/ui/slider'

import {
  ASPECT_PRESETS,
  MAX_ZOOM,
  MIN_ZOOM,
  STRAIGHTEN_RANGE,
} from './image-editor-types'

export type ImageEditorControlsProps = {
  aspectId: string
  onAspectChange: (id: string) => void
  /** Locked to a single ratio by the call site (e.g. an avatar) — hide the picker entirely. */
  lockAspect: boolean
  zoom: number
  onZoomChange: (zoom: number) => void
  /** Fine angle within the current 90° step, −45…45. */
  straighten: number
  onStraightenChange: (deg: number) => void
  onRotateStep: (delta: 90 | -90) => void
  flipHorizontal: boolean
  flipVertical: boolean
  onToggleFlipHorizontal: () => void
  onToggleFlipVertical: () => void
  onReset: () => void
  isDirty: boolean
}

function ControlRow({
  icon,
  label,
  value,
  children,
}: {
  icon: React.ReactNode
  label: string
  value: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <span className="text-muted-foreground [&_svg]:size-4" aria-hidden>
            {icon}
          </span>
          {label}
        </span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {value}
        </span>
      </div>
      {children}
    </div>
  )
}

export function ImageEditorControls({
  aspectId,
  onAspectChange,
  lockAspect,
  zoom,
  onZoomChange,
  straighten,
  onStraightenChange,
  onRotateStep,
  flipHorizontal,
  flipVertical,
  onToggleFlipHorizontal,
  onToggleFlipVertical,
  onReset,
  isDirty,
}: ImageEditorControlsProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-5">
      {lockAspect ? null : (
        <div className="space-y-2">
          <span className="text-sm font-medium text-foreground">
            {t('imageEditor.aspect.label')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onAspectChange(preset.id)}
                aria-pressed={aspectId === preset.id}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                  aspectId === preset.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/70 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                )}
              >
                {t(`imageEditor.aspect.${preset.labelKey}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      <ControlRow
        icon={<ZoomIn aria-hidden />}
        label={t('imageEditor.zoom')}
        value={`${zoom.toFixed(1)}×`}
      >
        <Slider
          value={[zoom]}
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.05}
          onValueChange={([v]) => onZoomChange(v ?? MIN_ZOOM)}
          aria-label={t('imageEditor.zoom')}
        />
      </ControlRow>

      <ControlRow
        icon={<RotateCw aria-hidden />}
        label={t('imageEditor.straighten')}
        value={`${straighten > 0 ? '+' : ''}${straighten.toFixed(0)}°`}
      >
        <Slider
          value={[straighten]}
          min={-STRAIGHTEN_RANGE}
          max={STRAIGHTEN_RANGE}
          step={1}
          // Snap back to true when the user lands within a degree of it — a 1° tilt nobody asked
          // for is more annoying to fix than to prevent.
          onValueChange={([v]) =>
            onStraightenChange(Math.abs(v ?? 0) <= 1 ? 0 : (v ?? 0))
          }
          aria-label={t('imageEditor.straighten')}
        />
      </ControlRow>

      <div className="space-y-2">
        <span className="text-sm font-medium text-foreground">
          {t('imageEditor.transform')}
        </span>
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRotateStep(-90)}
          >
            <RotateCcw className="mr-1.5 size-3.5" aria-hidden />
            {t('imageEditor.rotateLeft')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRotateStep(90)}
          >
            <RotateCw className="mr-1.5 size-3.5" aria-hidden />
            {t('imageEditor.rotateRight')}
          </Button>
          <Button
            type="button"
            variant={flipHorizontal ? 'secondary' : 'outline'}
            size="sm"
            aria-pressed={flipHorizontal}
            onClick={onToggleFlipHorizontal}
          >
            <FlipHorizontal className="mr-1.5 size-3.5" aria-hidden />
            {t('imageEditor.flipHorizontal')}
          </Button>
          <Button
            type="button"
            variant={flipVertical ? 'secondary' : 'outline'}
            size="sm"
            aria-pressed={flipVertical}
            onClick={onToggleFlipVertical}
          >
            <FlipVertical className="mr-1.5 size-3.5" aria-hidden />
            {t('imageEditor.flipVertical')}
          </Button>
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onReset}
        disabled={!isDirty}
        className="text-muted-foreground"
      >
        <Undo2 className="mr-1.5 size-3.5" aria-hidden />
        {t('imageEditor.reset')}
      </Button>
    </div>
  )
}
