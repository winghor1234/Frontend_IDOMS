import { ImagePlus, Pencil, Trash2, UploadCloud } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  ACCEPT_ATTR,
  ACCEPTED_FORMATS_LABEL,
  formatMaxImageSize,
  isAcceptedImageFile,
  isPreviewableImageFile,
  MAX_IMAGE_BYTES,
} from '@/shared/lib/image-accept'

import { ImageEditorDialog } from './ImageEditorDialog'
import { fetchImageAsFile } from './image-editor-canvas'
import type { AspectValue } from './image-editor-types'

/** Canvas cannot decode these, so there is nothing to crop. The backend converts them on upload. */
function isEditable(file: File): boolean {
  return isPreviewableImageFile(file) && file.type !== 'image/gif'
}

function formatBytes(bytes: number): string {
  if (!bytes) return ''
  const units = ['B', 'KB', 'MB']
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  )
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export type ImageInputProps = {
  /** Newly staged file, pending upload. */
  value: File | null
  /** Already-stored image URL, shown when nothing is staged and nothing was removed. */
  existingUrl?: string | null
  /** Name for the stored image, used when re-editing it. */
  existingFileName?: string
  removed?: boolean
  onChange: (next: { file: File | null; removed: boolean }) => void
  /** Fixed crop ratio. `null` keeps the source ratio; omit to let the user choose. */
  aspect?: AspectValue
  shape?: 'rect' | 'round'
  /** `contain` for logos that must not be cropped visually; `cover` for photos. */
  fit?: 'cover' | 'contain'
  /** Turn the crop step off entirely (raw pick straight into the form). */
  editorEnabled?: boolean
  /**
   * Hide the Remove action. For an image that is displayed here but owned elsewhere — a branch
   * logo inherited from the organization can be overridden, never deleted.
   */
  allowRemove?: boolean
  /** Replaces the file name under the preview, e.g. an inherited-from note. */
  caption?: React.ReactNode
  disabled?: boolean
}

/**
 * One single-image field: dropzone → optional crop/rotate editor → a staged `File`.
 *
 * Replaces five hand-rolled copies of the same hidden-input + validate + object-URL dance. The
 * output is always a plain `File`, so every existing upload path is unaffected by whether the
 * user cropped or not.
 */
export function ImageInput({
  value,
  existingUrl,
  existingFileName = 'image',
  removed = false,
  onChange,
  aspect,
  shape = 'rect',
  fit = 'contain',
  editorEnabled = true,
  allowRemove = true,
  caption,
  disabled,
}: ImageInputProps) {
  const { t } = useTranslation()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null)
  const [editing, setEditing] = React.useState<{
    src: string
    fileName: string
    /** Revoked on close only when we created it here. */
    owned: boolean
  } | null>(null)

  React.useEffect(() => {
    if (!(value instanceof File)) {
      setObjectUrl(null)
      return undefined
    }
    const url = URL.createObjectURL(value)
    setObjectUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  React.useEffect(() => {
    return () => {
      if (editing?.owned) URL.revokeObjectURL(editing.src)
    }
  }, [editing])

  const previewUrl = objectUrl ?? (removed ? null : existingUrl || null)
  const hasImage = Boolean(previewUrl)
  const isPending = value instanceof File

  const openEditorFor = (file: File) => {
    const url = URL.createObjectURL(file)
    setEditing({ src: url, fileName: file.name, owned: true })
  }

  const applyFile = React.useCallback(
    (picked: File | null | undefined) => {
      if (!picked) return
      if (!isAcceptedImageFile(picked)) {
        toast.error(
          t('imageEditor.errorType', { formats: ACCEPTED_FORMATS_LABEL })
        )
        return
      }
      if (picked.size > MAX_IMAGE_BYTES) {
        toast.error(t('imageEditor.errorSize', { size: formatMaxImageSize() }))
        return
      }
      if (editorEnabled && isEditable(picked)) {
        openEditorFor(picked)
        return
      }
      // HEIC/TIFF can't be decoded by canvas and GIF would lose its animation — stage as-is.
      onChange({ file: picked, removed: false })
      if (editorEnabled) toast.info(t('imageEditor.notEditable'))
    },
    [editorEnabled, onChange, t]
  )

  /** Re-edit what is already on screen: the staged file, or the stored image fetched back. */
  const handleEditCurrent = async () => {
    if (value instanceof File) {
      if (!isEditable(value)) {
        toast.info(t('imageEditor.notEditable'))
        return
      }
      openEditorFor(value)
      return
    }
    if (!existingUrl) return
    try {
      const file = await fetchImageAsFile(existingUrl, existingFileName)
      openEditorFor(file)
    } catch {
      // A stored object served without CORS headers taints the canvas, so it can be displayed
      // but never re-exported. Replacing it still works.
      toast.error(t('imageEditor.fetchFailed'))
    }
  }

  const closeEditor = () => {
    if (editing?.owned) URL.revokeObjectURL(editing.src)
    setEditing(null)
  }

  const handleRemove = () => {
    onChange({ file: null, removed: true })
    if (inputRef.current) inputRef.current.value = ''
  }

  const openPicker = () => inputRef.current?.click()

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          applyFile(e.target.files?.[0])
          // Reset first: picking the SAME file twice fires no change event otherwise.
          e.target.value = ''
        }}
      />

      {hasImage ? (
        <div className="rounded-xl border border-border/70 bg-muted/30">
          <div className="flex items-center gap-4 p-4">
            <div
              className={cn(
                'relative size-24 shrink-0 overflow-hidden border border-border/60 bg-background shadow-sm',
                shape === 'round' ? 'rounded-full' : 'rounded-lg'
              )}
            >
              <img
                src={previewUrl ?? ''}
                alt={t('imageEditor.previewAlt')}
                className={cn(
                  'size-full',
                  fit === 'cover' ? 'object-cover' : 'object-contain'
                )}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
                  isPending
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                )}
              >
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    isPending ? 'bg-amber-500' : 'bg-emerald-500'
                  )}
                />
                {isPending ? t('imageEditor.pending') : t('imageEditor.saved')}
              </span>
              <p className="truncate text-sm font-medium text-foreground">
                {value instanceof File ? value.name : t('imageEditor.current')}
              </p>
              {value instanceof File ? (
                <p className="text-xs text-muted-foreground">
                  {formatBytes(value.size)}
                </p>
              ) : caption ? (
                <p className="text-xs text-muted-foreground">{caption}</p>
              ) : null}
              <div className="flex flex-wrap gap-2 pt-1">
                {editorEnabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={() => void handleEditCurrent()}
                  >
                    <Pencil className="mr-1.5 size-3.5" aria-hidden />
                    {t('imageEditor.edit')}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={openPicker}
                >
                  <ImagePlus className="mr-1.5 size-3.5" aria-hidden />
                  {t('imageEditor.replace')}
                </Button>
                {allowRemove ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    className="text-destructive hover:text-destructive"
                    onClick={handleRemove}
                  >
                    <Trash2 className="mr-1.5 size-3.5" aria-hidden />
                    {t('imageEditor.remove')}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={openPicker}
          onDragOver={(e) => {
            e.preventDefault()
            if (!isDragging) setIsDragging(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setIsDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            applyFile(e.dataTransfer.files?.[0])
          }}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border/70 bg-muted/20 hover:border-primary/50 hover:bg-muted/40',
            disabled && 'cursor-not-allowed opacity-60'
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UploadCloud className="size-6" aria-hidden />
          </span>
          <span className="space-y-1">
            <span className="block text-sm font-medium text-foreground">
              <span className="text-primary">{t('imageEditor.browse')}</span>{' '}
              {t('imageEditor.dropHint')}
            </span>
            {/* Built from the shared constants, so the copy can never drift from what the
                backend actually accepts the way the old hard-coded "SVG · 5 MB" string did. */}
            <span className="block text-xs text-muted-foreground">
              {t('imageEditor.formats', {
                formats: ACCEPTED_FORMATS_LABEL,
                size: formatMaxImageSize(),
              })}
            </span>
          </span>
        </button>
      )}

      <ImageEditorDialog
        open={Boolean(editing)}
        src={editing?.src ?? null}
        fileName={editing?.fileName ?? 'image'}
        lockedAspect={aspect}
        shape={shape}
        onCancel={closeEditor}
        onApply={({ file }) => {
          onChange({ file, removed: false })
          closeEditor()
        }}
      />
    </>
  )
}
