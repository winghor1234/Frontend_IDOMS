/**
 * Single source of truth for which images the UI offers and accepts.
 *
 * Mirrors the image subset of the backend's `UPLOAD_ALLOWED_MIME`
 * (`nafri-backend/src/config/env.ts`), enforced for every upload route by
 * `src/common/middleware/upload.ts`. Keep the two lists in sync.
 *
 * The backend re-encodes JPEG/PNG/WebP/TIFF/AVIF/HEIC/HEIF to WebP on the way in;
 * GIF (animation) is stored verbatim. SVG and BMP are deliberately absent — the
 * backend rejects both.
 */
export const ACCEPTED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/tiff',
  'image/avif',
] as const

/** `accept` attribute for `<input type="file">`. */
export const ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(',')

/** Short human label for hints and validation messages. */
export const ACCEPTED_FORMATS_LABEL = 'PNG, JPG, WebP, GIF, HEIC, TIFF, AVIF'

/** Matches the backend's `UPLOAD_MAX_SIZE_MB=100`. */
export const MAX_IMAGE_BYTES = 100 * 1024 * 1024

/** e.g. `100MB` — for hint copy and `{{size}}` interpolation. */
export function formatMaxImageSize(): string {
  return `${MAX_IMAGE_BYTES / (1024 * 1024)}MB`
}

/**
 * Fallback for files the browser hands over with an empty or generic MIME type
 * — common for `.heic` and `.tif`. Mirrors the backend's own extension fallback
 * in `upload.ts`; it does not widen the accepted set.
 */
const KNOWN_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'heic',
  'heif',
  'tif',
  'tiff',
  'avif',
])

function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

/** Whether a selected/dropped file is an image this app will upload. */
export function isAcceptedImageFile(file: File): boolean {
  if ((ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return true
  }
  return KNOWN_IMAGE_EXTENSIONS.has(fileExtension(file.name))
}

/** Formats browsers generally cannot render in an `<img>` for preview. */
const UNPREVIEWABLE_EXTENSIONS = new Set(['heic', 'heif', 'tif', 'tiff'])
const UNPREVIEWABLE_TYPES = new Set(['image/heic', 'image/heif', 'image/tiff'])

/** Whether this file can likely be previewed via `<img>` before upload. */
export function isPreviewableImageFile(file: File): boolean {
  if (file.type && UNPREVIEWABLE_TYPES.has(file.type)) return false
  return !UNPREVIEWABLE_EXTENSIONS.has(fileExtension(file.name))
}

export function getImageFormatLabel(mime: string | null): string {
  if (!mime) return 'Unknown'
  const map: Record<string, string> = {
    'image/jpeg': 'JPEG',
    'image/jpg': 'JPEG',
    'image/png': 'PNG',
    'image/webp': 'WebP',
    'image/gif': 'GIF',
    'image/heic': 'HEIC',
    'image/heif': 'HEIF',
    'image/tiff': 'TIFF',
    'image/avif': 'AVIF',
  }
  return map[mime] || mime
}
