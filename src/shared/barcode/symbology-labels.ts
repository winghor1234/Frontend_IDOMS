import type { RenderableBarcodeSymbology } from './types'

/**
 * Display names for the symbology picker. Deliberately NOT i18n keys — these are international
 * standard names (the same way the existing `barcode.invalid.*` messages keep "EAN-13",
 * "CODE128" untranslated inside otherwise-Lao sentences) and translating "Code 128" would only
 * make it harder for an operator to match against what's printed on their scanner or printer
 * documentation.
 */
export const SYMBOLOGY_DISPLAY_NAME: Record<
  RenderableBarcodeSymbology,
  string
> = {
  EAN13: 'EAN-13',
  EAN8: 'EAN-8',
  UPCA: 'UPC-A',
  UPCE: 'UPC-E',
  CODE128: 'Code 128',
  CODE39: 'Code 39',
  ITF: 'ITF (Interleaved 2 of 5)',
}
