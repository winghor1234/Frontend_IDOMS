import { XIcon } from 'lucide-react'
import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/core/utils/cn'
import { ImageEditorDialog } from '@/shared/components/image-editor'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/shared/components/ui/avatar'
import { Button } from '@/shared/components/ui/button'
import {
  ACCEPT_ATTR,
  ACCEPTED_FORMATS_LABEL,
  isAcceptedImageFile,
  isPreviewableImageFile,
  MAX_IMAGE_BYTES,
} from '@/shared/lib/image-accept'
import type { TFunction } from 'i18next'


export type AvatarUploadProps = {
  value?: string | null // preview URL (when immediate mode)
  onChange?: (next: string | null) => void // set URL (immediate)
  onUpload?: (file: File) => Promise<string> // returns URL (immediate)
  onFileSelect?: (file: File | null) => void // deferred mode: emit selected file
  accept?: string // e.g. image/*
  maxSizeBytes?: number // optional size limit
  disabled?: boolean
  className?: string
  labels?: {
    upload?: string
    remove?: string
    change?: string
    invalidType?: string
    tooLarge?: string
  },
  k: TFunction
}

export function AvatarUpload({
  value,
  onChange,
  onUpload,
  onFileSelect,
  accept = ACCEPT_ATTR,
  maxSizeBytes = MAX_IMAGE_BYTES,
  disabled = false,
  className,
  labels,
  k
}: AvatarUploadProps) {
  const [preview, setPreview] = useState<string | null>(value ?? null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [editing, setEditing] = useState<{
    src: string
    fileName: string
  } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)

  useEffect(() => {
    setPreview(value ?? null)
  }, [value])

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  const onPick = () => inputRef.current?.click()

  /**
   * Take the picked (and possibly cropped) file the rest of the way. Split out of `onFile` so the
   * editor's "Apply" can re-enter the same staging/upload path.
   */
  const commitFile = async (file: File) => {
    // Deferred mode: no onUpload provided
    if (!onUpload) {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      const url = URL.createObjectURL(file)
      objectUrlRef.current = url
      setPreview(url)
      onFileSelect?.(file)
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    // Immediate upload mode
    setUploading(true)
    try {
      const url = await onUpload(file)
      setPreview(url)
      onChange?.(url)
    } catch (err) {
      setError((err as Error)?.message ?? 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Reset first: picking the SAME file twice fires no change event otherwise.
    e.target.value = ''
    if (!file) return
    setError(null)
    if (!isAcceptedImageFile(file)) {
      setError(
        labels?.invalidType ??
          `Unsupported file type. Use ${ACCEPTED_FORMATS_LABEL}.`
      )
      return
    }
    if (file.size > maxSizeBytes) {
      setError(labels?.tooLarge ?? 'File too large')
      return
    }
    // An avatar is always shown as a circle, so framing it is the whole job — crop first. HEIC
    // and TIFF can't be decoded by canvas, so those go straight through and the backend converts.
    if (isPreviewableImageFile(file) && file.type !== 'image/gif') {
      setEditing({ src: URL.createObjectURL(file), fileName: file.name })
      return
    }
    void commitFile(file)
  }

  const closeEditor = () => {
    if (editing) URL.revokeObjectURL(editing.src)
    setEditing(null)
  }

  const clear = () => {
    setPreview(null)
    if (onUpload) onChange?.(null)
    else onFileSelect?.(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <Avatar className="size-16">
        {preview ? (
          <AvatarImage src={preview} alt="avatar" />
        ) : (
          <AvatarFallback>{k('profile.image')}</AvatarFallback>
        )}
      </Avatar>
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || uploading}
            onClick={onPick}
          >
            {preview
              ? (labels?.change ?? k('profile.change'))
              : (labels?.upload ??  k('profile.upload'))}
          </Button>
          {preview ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || uploading}
              onClick={clear}
            >
              <XIcon className="mr-1 h-4 w-4" />
              {labels?.remove ??  k('profile.removed')}
            </Button>
          ) : null}
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={onFile}
            disabled={disabled}
          />
        </div>
        {uploading ? (
          <p className="text-muted-foreground text-base">Uploading...</p>
        ) : null}
        {error ? <p className="text-destructive text-base">{error}</p> : null}
      </div>

      <ImageEditorDialog
        open={Boolean(editing)}
        src={editing?.src ?? null}
        fileName={editing?.fileName ?? 'avatar'}
        lockedAspect={1}
        shape="round"
        onCancel={closeEditor}
        onApply={({ file }) => {
          closeEditor()
          void commitFile(file)
        }}
      />
    </div>
  )
}
