import { rowsToCsv } from '@/shared/utils/to-csv'

import type { BarcodeLabelData, RenderedBarcodeLabel } from '../types'

export interface LabelsCsvHeaders {
  name: string
  sku: string
  barcode: string
  category: string
  unit: string
  price: string
  branch: string
  file: string
  symbology: string
  downgraded: string
}

/**
 * The manifest that rides alongside the PNGs in the ZIP. Filenames inside the archive are
 * ASCII-slugged for macOS Info-ZIP compatibility (see `asciiStem` in
 * `src/shared/barcode/label-filename.ts`), so this is what carries the real — usually Lao —
 * item name back to whoever opens the archive.
 *
 * All ten columns are emitted for every domain, including ones the domain cannot fill (a
 * domain with no unit leaves that cell blank). A stable manifest schema is worth more than a
 * per-domain column list: filtering by `spec.supportedFields` would mean two exports of the
 * same module with different saved configs produced differently-SHAPED CSVs, which breaks any
 * downstream sheet or script that consumes them.
 *
 * `price` carries the label's PRE-FORMATTED string ("₭25,000"), matching what was printed.
 * It deliberately no longer emits raw minor units: a bare `250000` under a header reading
 * "Cost per unit" is unreadable for any currency with a non-zero exponent, and this was the
 * last place outside a module adapter that touched money.
 */
export function barcodeLabelsCsv(
  labels: BarcodeLabelData[],
  ready: RenderedBarcodeLabel[],
  headers: LabelsCsvHeaders
): string {
  const byId = new Map(labels.map((label) => [label.id, label]))
  return rowsToCsv(ready, [
    { header: headers.name, value: (r) => byId.get(r.id)?.name ?? '' },
    { header: headers.sku, value: (r) => byId.get(r.id)?.sku ?? '' },
    { header: headers.barcode, value: (r) => byId.get(r.id)?.barcode ?? '' },
    { header: headers.category, value: (r) => byId.get(r.id)?.category ?? '' },
    { header: headers.unit, value: (r) => byId.get(r.id)?.unit ?? '' },
    { header: headers.price, value: (r) => byId.get(r.id)?.price ?? '' },
    { header: headers.branch, value: (r) => byId.get(r.id)?.branch ?? '' },
    { header: headers.file, value: (r) => r.fileName },
    { header: headers.symbology, value: (r) => r.symbology },
    { header: headers.downgraded, value: (r) => (r.downgraded ? 'yes' : '') },
  ])
}
