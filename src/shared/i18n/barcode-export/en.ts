/**
 * Copy for the barcode-label export renderer and its configuration dialog — everything under
 * `barcodeExport.*`. Product-agnostic on purpose (mirrors `src/shared/barcode/` itself): it does
 * not know it is currently only wired to inventories.
 *
 * Kept separate from `src/shared/i18n/barcode/` (the `barcode.*` bundle): that file's
 * `invalid.*` values are the literal return contract of `validateBarcode()` — burying it under
 * ~45 export-dialog keys would make the contract hard to find.
 *
 * Symbology names (EAN-13, Code 128, …) are deliberately NOT here — see
 * `src/shared/barcode/symbology-labels.ts`. They're international standard names, not prose.
 *
 * Deliberately NOT `as const` — that narrows every value to a literal and breaks the `lo`
 * bundle's `typeof en` annotation.
 */
export const en = {
  barcodeExport: {
    section: {
      dimensions: {
        title: 'Label dimension & symbology',
        description: 'Paper size, resolution, and barcode type',
      },
      fields: {
        title: 'Label field elements',
        description: 'What prints on the label',
      },
      naming: {
        title: 'Naming pattern & output',
        description: 'How exported files are named',
      },
    },
    presetFormats: 'Preset formats',
    customDimensions: 'Custom dimensions (mm)',
    width: 'Width',
    height: 'Height',
    dpi: 'DPI output',
    symbology: 'Symbology',
    symbologyAuto: 'Auto-detect',
    background: 'Background',
    backgroundWhite: 'Solid white (standard)',
    backgroundTransparent: 'Transparent',
    size: '{{w}} × {{h}} mm',
    sizeHint: {
      L100x60: 'Shipping label',
      L60x40: 'Standard label',
      L50x30: 'Shelf edge tag',
      L40x25: 'Shelf tag',
      L35x25: 'Compact bin tag',
      CUSTOM: 'Custom',
    },
    field: {
      name: { label: 'Item name / title', hint: 'Auto-wraps up to two lines' },
      sku: { label: 'SKU', hint: 'Internal reference code' },
      barcode: {
        label: 'Readable digits',
        hint: 'Numerals printed under the bars',
      },
      category: { label: 'Category badge', hint: 'e.g. Food packaging' },
      unit: { label: 'Unit', hint: 'Stocking unit, e.g. box, kg' },
      price: {
        label: 'Price',
        hint: 'Printed under the item name',
      },
      branch: { label: 'Branch', hint: 'Which branch this record belongs to' },
    },
    filenamePattern: 'Filename pattern',
    filenameTokenLegend: 'Insert variable',
    filenamePreview: 'Preview: {{filename}}.png',
    fallbackToggle: 'Fall back to Code 128 when a value does not fit',
    fallbackHint: 'Keeps the label scannable instead of skipping the item',
    resetPattern: 'Reset pattern',
    previewTitle: 'Real-time preview',
    previewItemOf: 'Item {{current}} of {{total}}',
    previewEmpty: 'Select an item to preview',
    statusSelected_one: '{{count}} selected',
    statusSelected_other: '{{count}} selected',
    statusReady_one: '{{count}} ready',
    statusReady_other: '{{count}} ready',
    statusNoBarcode_one: '{{count}} without a barcode',
    statusNoBarcode_other: '{{count}} without a barcode',
    preparing: 'Preparing {{done}} of {{total}}…',
    skippedTitle: 'Skipped items',
    skippedReason: {
      noBarcode: 'No barcode value',
      invalid: 'Invalid for the selected symbology',
      tooSmall: 'Too small to print a scannable barcode',
      encodeFailed: 'Could not encode this value',
    },
    resetDefaults: 'Reset defaults',
    close: 'Close',
    generateZip: 'Generate & download ZIP',
    downloadPng: 'Download PNG',
    customize: 'Customize…',
    csv: {
      name: 'Item name',
      sku: 'SKU',
      barcode: 'Barcode',
      category: 'Category',
      unit: 'Unit',
      price: 'Price',
      branch: 'Branch',
      file: 'File',
      symbology: 'Symbology',
      downgraded: 'Downgraded to Code 128',
    },
  },
}

export type BarcodeExportI18nBundle = typeof en
