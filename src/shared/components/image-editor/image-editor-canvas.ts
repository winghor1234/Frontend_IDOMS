import {
  type CropPixels,
  type EditorTransform,
  MAX_OUTPUT_DIMENSION,
} from './image-editor-types'

/**
 * Canvas plumbing for the image editor — the only place in any frontend that touches pixels.
 *
 * Everything else in the app stages a raw `File` and lets the backend transform it. The editor
 * still hands back a `File`, so every downstream upload path (`apiClient.postForm`) is
 * untouched by its existence.
 */

/** Output MIME. WebP is in the backend's allowlist, is universally decodable, and matches
 *  the format the server re-encodes every upload to anyway. */
const OUTPUT_MIME = 'image/webp'
const OUTPUT_QUALITY = 0.92

export class ImageEditorLoadError extends Error {
  constructor(cause?: unknown) {
    super('The image could not be loaded for editing')
    this.name = 'ImageEditorLoadError'
    this.cause = cause
  }
}

/** Decode a blob/object URL into an `HTMLImageElement`, rejecting rather than hanging. */
export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    // Only meaningful for remote sources; harmless for object URLs. Without it a presigned
    // bucket URL taints the canvas and `toBlob` throws SecurityError at export time.
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = (e) => reject(new ImageEditorLoadError(e))
    img.src = src
  })
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180
}

/**
 * Draw the source rotated + flipped onto a canvas sized to its rotated bounding box, so no corner
 * is clipped. The crop rectangle is expressed against THIS space, which is what react-easy-crop
 * reports back.
 */
function drawTransformed(
  image: HTMLImageElement,
  transform: EditorTransform
): HTMLCanvasElement {
  const { rotation, flipHorizontal, flipVertical } = transform
  const rad = toRadians(rotation)
  const sin = Math.abs(Math.sin(rad))
  const cos = Math.abs(Math.cos(rad))
  const w = image.naturalWidth
  const h = image.naturalHeight

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * cos + h * sin)
  canvas.height = Math.round(w * sin + h * cos)

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageEditorLoadError('2d context unavailable')

  ctx.imageSmoothingQuality = 'high'
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate(rad)
  ctx.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1)
  ctx.drawImage(image, -w / 2, -h / 2)

  return canvas
}

/** Longest-edge clamp, preserving aspect. Mirrors the backend's `fit: 'inside'` resize. */
function clampToMaxDimension(crop: CropPixels): {
  width: number
  height: number
} {
  const longest = Math.max(crop.width, crop.height)
  if (longest <= MAX_OUTPUT_DIMENSION) {
    return { width: Math.round(crop.width), height: Math.round(crop.height) }
  }
  const scale = MAX_OUTPUT_DIMENSION / longest
  return {
    width: Math.round(crop.width * scale),
    height: Math.round(crop.height * scale),
  }
}

/** `photo.heic` → `photo.webp`; a name with no extension just gains one. */
export function toWebpFileName(original: string): string {
  const stem = original.replace(/\.[^./\\]+$/, '') || 'image'
  return `${stem}.webp`
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : // Thrown for a tainted canvas (a remote source without CORS headers) and when the
            // browser refuses the requested type. Callers degrade to "replace the image".
            reject(new ImageEditorLoadError('canvas.toBlob returned null')),
      OUTPUT_MIME,
      OUTPUT_QUALITY
    )
  })
}

/**
 * Apply `transform` to `src` and return a new `File`.
 *
 * A zero-area crop means "the user never moved anything" — export the whole transformed frame
 * rather than a 0×0 image.
 */
export async function exportEditedImage(
  src: string,
  transform: EditorTransform,
  fileName: string
): Promise<{ file: File; width: number; height: number }> {
  const image = await loadImageElement(src)
  const rotated = drawTransformed(image, transform)

  const crop: CropPixels =
    transform.crop.width > 0 && transform.crop.height > 0
      ? transform.crop
      : { x: 0, y: 0, width: rotated.width, height: rotated.height }

  const { width, height } = clampToMaxDimension(crop)

  const out = document.createElement('canvas')
  out.width = Math.max(1, width)
  out.height = Math.max(1, height)
  const ctx = out.getContext('2d')
  if (!ctx) throw new ImageEditorLoadError('2d context unavailable')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    rotated,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    out.width,
    out.height
  )

  const blob = await canvasToBlob(out)
  const file = new File([blob], toWebpFileName(fileName), { type: OUTPUT_MIME })
  return { file, width: out.width, height: out.height }
}

/**
 * Fetch an already-stored image (a presigned URL) as a `File` so it can be re-edited.
 *
 * Throws when the bucket serves no CORS headers — callers fall back to "replace the image"
 * rather than presenting an editor that cannot export.
 */
export async function fetchImageAsFile(
  url: string,
  fileName: string
): Promise<File> {
  const res = await fetch(url, { mode: 'cors' })
  if (!res.ok) throw new ImageEditorLoadError(`HTTP ${res.status}`)
  const blob = await res.blob()
  return new File([blob], fileName, { type: blob.type || 'image/*' })
}
