import { getImageFormatLabel, MAX_IMAGE_BYTES } from '@/shared/lib/image-accept'

export type ImageStatus =
  | 'existing'
  | 'queued'
  | 'uploading'
  | 'success'
  | 'error'

export interface ImageItem {
  id: string
  image_file: File | null
  image_url: string | null
  preview_url: string
  name: string
  sizeBytes: number | null
  width: number | null
  height: number | null
  mimeType: string | null
  status: ImageStatus
  progress: number
  is_cover: boolean
  error?: string
}

export interface ExistingImage {
  /** Display URL (`<img src>`), e.g. presigned HTTPS URL. */
  image_url: string
  /** Object storage key when `image_url` is not the key (e.g. Wasabi). Omit for legacy single-field URLs. */
  storage_key?: string
  width?: number
  height?: number
  sizeBytes?: number
  mimeType?: string
  name?: string
}

export interface SavePayload {
  existing_image_urls_to_keep: string[]
  existing_image_urls_to_delete: string[]
  new_image_files_to_upload: File[]
  cover_url: string | null
  cover_file: File | null
  ordered_images: Array<{ type: 'url' | 'file'; value: string }>
  /** Same order as ordered_images; value is image url (existing) or `file:${id}` (new). Use for mapping description by id/url. */
  ordered_ids: string[]
}

// Accepted formats, size cap and file predicates live in one place so every
// image input across the app offers exactly what the backend will store.
export {
  ACCEPT_ATTR,
  ACCEPTED_FORMATS_LABEL,
  ACCEPTED_IMAGE_TYPES,
  formatMaxImageSize,
  isAcceptedImageFile,
  isPreviewableImageFile,
} from '@/shared/lib/image-accept'

export const MAX_FILE_SIZE = MAX_IMAGE_BYTES
export const MAX_IMAGES = 10

export function formatFileSize(bytes: number | null): string {
  if (bytes == null) return 'Unknown'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const getFormatLabel = getImageFormatLabel

export function computeAspectRatio(w: number | null, h: number | null): string {
  if (!w || !h) return 'N/A'
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  const d = gcd(w, h)
  return `${w / d}:${h / d}`
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}
