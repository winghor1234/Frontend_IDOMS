/**
 * App-wide strings for the shared image input + crop/rotate editor, so every module that accepts
 * an image reads the same copy. Canonical shape: the `lo` bundle is typed as
 * `ImageEditorI18nBundle`, so a missing or extra key fails typecheck. Merged into the global
 * `translation` namespace by `core/i18n/register-all`, resolved as `imageEditor.*`.
 *
 * `formats` and the two error strings interpolate from `shared/lib/image-accept` rather than
 * naming formats inline — the copy they replaced claimed "SVG · up to 5 MB" while the backend
 * rejects SVG and caps at 100 MB.
 */
export const en = {
  imageEditor: {
    // ── Dropzone / staged file ──────────────────────────────────────────────
    browse: 'Click to upload',
    dropHint: 'or drag and drop',
    formats: '{{formats}} · up to {{size}}',
    previewAlt: 'Image preview',
    pending: 'Pending upload',
    saved: 'Saved',
    current: 'Current image',
    edit: 'Edit',
    replace: 'Replace',
    remove: 'Remove',
    errorType: 'Unsupported file type. Use {{formats}}.',
    errorSize: 'Image is too large. Maximum size is {{size}}.',
    notEditable:
      'This format is converted when you save, so it cannot be cropped here.',
    fetchFailed:
      'This image could not be opened for editing. Replace it instead.',

    // ── Editor ──────────────────────────────────────────────────────────────
    title: 'Adjust image',
    description: 'Crop, rotate and zoom before saving.',
    zoom: 'Zoom',
    straighten: 'Straighten',
    transform: 'Rotate and flip',
    rotateLeft: 'Left',
    rotateRight: 'Right',
    flipHorizontal: 'Flip',
    flipVertical: 'Flip up',
    reset: 'Reset changes',
    cancel: 'Cancel',
    apply: 'Apply',
    applying: 'Applying…',
    exportFailed: 'The edit could not be applied. Try replacing the image.',
    aspect: {
      label: 'Shape',
      original: 'Original',
      square: 'Square',
      landscape: '4:3',
      portrait: '3:4',
      wide: '16:9',
    },
  },
}

export type ImageEditorI18nBundle = typeof en
