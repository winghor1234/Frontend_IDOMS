/**
 * Shared barcode-field strings, merged into the global `translation` namespace by
 * `core/i18n/register-all` and resolved as `barcode.*`.
 *
 * They live here rather than in a module bundle because `FormBarcodeInput` is one component used
 * by two modules (products, inventories) plus the Excel import review grid. Its copy — the
 * Generate/Copy buttons and every symbology rejection — was hardcoded English in an app that
 * ships in Lao too, so a Lao operator got Lao chrome around an English "Invalid EAN-13 check
 * digit."
 *
 * `invalid.*` values are the reasons `validateBarcode` returns; it yields KEYS, and the component
 * resolves them, so the same validator can be called from a non-React caller without dragging a
 * translator through it.
 */
export const en = {
  barcode: {
    label: 'Barcode',
    placeholder: 'Optional',
    generate: 'Generate',
    copy: 'Copy',
    copied: 'Barcode copied',
    scan: 'Scan barcode',
    nothingToCopy: 'Nothing to copy',
    nothingToCopyHint: 'Enter or generate a barcode first.',
    copyFailed: 'Could not copy',
    copyFailedHint: 'Clipboard access was denied.',
    invalid: {
      ean13Length: 'EAN-13 requires 13 digits.',
      ean13Check: 'Invalid EAN-13 check digit.',
      ean8: 'EAN-8 requires 8 digits.',
      upcaLength: 'UPC-A requires 12 digits.',
      upcaCheck: 'Invalid UPC-A check digit.',
      upce: 'UPC-E requires 6–8 digits.',
      code128: 'CODE128 must be 1–80 characters.',
      code39: 'CODE39 only accepts A–Z, 0–9 and -. $/+%.',
      itf: 'ITF requires an even count of digits.',
      qr: 'QR payload too long.',
      plu: 'PLU requires 4–5 digits.',
      spaces: 'A barcode cannot contain spaces.',
    },
  },
}

export type BarcodeI18nBundle = typeof en
