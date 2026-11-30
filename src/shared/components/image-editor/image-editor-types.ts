/**
 * Shared vocabulary for the image editor.
 *
 * Everything here is about the *client-side* edit. The backend still re-encodes whatever it
 * receives to WebP (`infra/images/image-processing.ts`, sharp, max 2560px), so the editor's job is
 * framing — crop, rotation, flip — not compression.
 */

/** A crop rectangle in SOURCE-image pixels, which is what `exportEditedImage` draws from. */
export type CropPixels = {
  x: number
  y: number
  width: number
  height: number
}

export type EditorTransform = {
  /** Degrees, clockwise. 90° steps from the buttons plus the straighten slider's fine angle. */
  rotation: number
  flipHorizontal: boolean
  flipVertical: boolean
  crop: CropPixels
}

/**
 * `null` means "the source image's own ratio" — the whole frame, nothing cropped away. Logos
 * need this: cropping one to a square is how you lose half an organization's name.
 *
 * There is no free-hand crop box. react-easy-crop pans and zooms the image behind a
 * ratio-locked frame rather than offering resize handles, and pretending otherwise would mean
 * hand-rolling the gesture layer we adopted the library to avoid. "Original" is the escape hatch.
 */
export type AspectValue = number | null

export type AspectPreset = {
  id: string
  /** i18n key suffix under `imageEditor.aspect.*`. */
  labelKey: string
  value: AspectValue
}

/** Presets offered in the editor. `original` resolves against the loaded image at runtime. */
export const ASPECT_PRESETS: readonly AspectPreset[] = [
  { id: 'original', labelKey: 'original', value: null },
  { id: 'square', labelKey: 'square', value: 1 },
  { id: 'landscape', labelKey: 'landscape', value: 4 / 3 },
  { id: 'portrait', labelKey: 'portrait', value: 3 / 4 },
  { id: 'wide', labelKey: 'wide', value: 16 / 9 },
] as const

/** Mirrors the backend's own `MAX_DIMENSION`, so we never hand it pixels it will only throw away. */
export const MAX_OUTPUT_DIMENSION = 2560

/** Straighten range, in degrees either side of the 90° step. */
export const STRAIGHTEN_RANGE = 45

export const MIN_ZOOM = 1
export const MAX_ZOOM = 5

export const DEFAULT_TRANSFORM: EditorTransform = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  crop: { x: 0, y: 0, width: 0, height: 0 },
}

/** What the dialog hands back when the user applies an edit. */
export type ImageEditorResult = {
  file: File
  width: number
  height: number
}
