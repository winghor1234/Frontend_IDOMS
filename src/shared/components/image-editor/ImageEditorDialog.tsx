import * as React from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import { useTranslation } from 'react-i18next'

import { useIsMobile } from '@/core/hooks/use-mobile'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/shared/components/ui/drawer'

import { ImageEditorControls } from './ImageEditorControls'
import { exportEditedImage } from './image-editor-canvas'
import {
  ASPECT_PRESETS,
  type AspectValue,
  type ImageEditorResult,
  MIN_ZOOM,
} from './image-editor-types'

export type ImageEditorDialogProps = {
  open: boolean
  /** Object URL (or presigned URL) of the image being edited. */
  src: string | null
  fileName: string
  /** Fixed ratio from the call site. When set the aspect picker is hidden. */
  lockedAspect?: AspectValue
  /** Round mask for avatars — cosmetic only; the exported file is still a rectangle. */
  shape?: 'rect' | 'round'
  onCancel: () => void
  onApply: (result: ImageEditorResult) => void
}

/**
 * Crop · rotate · zoom · flip, over a responsive shell.
 *
 * Dialog on desktop, Drawer on mobile, chosen with a JS hook rather than CSS: a Radix modal that
 * is merely `hidden` is still OPEN, and its `pointer-events: none` on `body` freezes the page
 * behind it. Exactly one of the two ever mounts.
 */
export function ImageEditorDialog({
  open,
  src,
  fileName,
  lockedAspect,
  shape = 'rect',
  onCancel,
  onApply,
}: ImageEditorDialogProps) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()

  const [crop, setCrop] = React.useState({ x: 0, y: 0 })
  const [zoom, setZoom] = React.useState(MIN_ZOOM)
  const [quarterTurns, setQuarterTurns] = React.useState(0)
  const [straighten, setStraighten] = React.useState(0)
  const [flipHorizontal, setFlipHorizontal] = React.useState(false)
  const [flipVertical, setFlipVertical] = React.useState(false)
  const [aspectId, setAspectId] = React.useState('original')
  const [naturalAspect, setNaturalAspect] = React.useState<number | null>(null)
  const [areaPixels, setAreaPixels] = React.useState<Area | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const rotation = quarterTurns * 90 + straighten
  const lockAspect = lockedAspect !== undefined

  const reset = React.useCallback(() => {
    setCrop({ x: 0, y: 0 })
    setZoom(MIN_ZOOM)
    setQuarterTurns(0)
    setStraighten(0)
    setFlipHorizontal(false)
    setFlipVertical(false)
    setAspectId('original')
    setError(null)
  }, [])

  // Fresh state per image. Seeded on open only — resetting on every render would fight the user.
  React.useEffect(() => {
    if (open) reset()
  }, [open, src, reset])

  const isDirty =
    zoom !== MIN_ZOOM ||
    quarterTurns !== 0 ||
    straighten !== 0 ||
    flipHorizontal ||
    flipVertical ||
    aspectId !== 'original'

  const aspect = lockAspect
    ? (lockedAspect ?? naturalAspect ?? 1)
    : (ASPECT_PRESETS.find((p) => p.id === aspectId)?.value ??
      naturalAspect ??
      1)

  const handleApply = async () => {
    if (!src) return
    setIsSaving(true)
    setError(null)
    try {
      const { file, width, height } = await exportEditedImage(
        src,
        {
          rotation,
          flipHorizontal,
          flipVertical,
          crop: areaPixels
            ? {
                x: areaPixels.x,
                y: areaPixels.y,
                width: areaPixels.width,
                height: areaPixels.height,
              }
            : { x: 0, y: 0, width: 0, height: 0 },
        },
        fileName
      )
      onApply({ file, width, height })
    } catch {
      // Most likely a tainted canvas: a stored image served without CORS headers. Say so plainly
      // instead of closing on a silent failure.
      setError(t('imageEditor.exportFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  const body = (
    <div className="flex flex-col gap-5 lg:flex-row">
      <div
        className={cn(
          'relative aspect-square w-full shrink-0 overflow-hidden rounded-xl bg-neutral-900 lg:aspect-auto lg:h-[22rem] lg:flex-1'
        )}
      >
        {src ? (
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspect}
            cropShape={shape === 'round' ? 'round' : 'rect'}
            objectFit="contain"
            showGrid
            restrictPosition={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_area, pixels) => setAreaPixels(pixels)}
            onMediaLoaded={({ naturalWidth, naturalHeight }) =>
              setNaturalAspect(naturalWidth / naturalHeight)
            }
            transform={[
              `translate(${crop.x}px, ${crop.y}px)`,
              `rotateZ(${rotation}deg)`,
              `rotateY(${flipHorizontal ? 180 : 0}deg)`,
              `rotateX(${flipVertical ? 180 : 0}deg)`,
              `scale(${zoom})`,
            ].join(' ')}
          />
        ) : null}
      </div>

      <div className="lg:w-72 lg:shrink-0">
        <ImageEditorControls
          aspectId={aspectId}
          onAspectChange={setAspectId}
          lockAspect={lockAspect}
          zoom={zoom}
          onZoomChange={setZoom}
          straighten={straighten}
          onStraightenChange={setStraighten}
          onRotateStep={(delta) =>
            setQuarterTurns((n) => (n + delta / 90 + 4) % 4)
          }
          flipHorizontal={flipHorizontal}
          flipVertical={flipVertical}
          onToggleFlipHorizontal={() => setFlipHorizontal((v) => !v)}
          onToggleFlipVertical={() => setFlipVertical((v) => !v)}
          onReset={reset}
          isDirty={isDirty}
        />
        {error ? (
          <p className="mt-4 text-sm text-destructive">{error}</p>
        ) : null}
      </div>
    </div>
  )

  const actions = (
    <>
      <Button type="button" variant="outline" onClick={onCancel}>
        {t('imageEditor.cancel')}
      </Button>
      <Button
        type="button"
        onClick={() => void handleApply()}
        disabled={isSaving || !src}
      >
        {isSaving ? t('imageEditor.applying') : t('imageEditor.apply')}
      </Button>
    </>
  )

  const title = t('imageEditor.title')
  const description = t('imageEditor.description')

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={(next) => !next && onCancel()}>
        <DrawerContent className="max-h-[92vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-2">{body}</div>
          <DrawerFooter className="flex-row justify-end gap-2">
            {actions}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {body}
        <DialogFooter>{actions}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
