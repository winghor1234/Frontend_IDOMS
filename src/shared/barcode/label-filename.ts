/**
 * Filename pattern resolution for exported label PNGs.
 *
 * The pattern is a small token language, not a template engine: `{sku}` `{barcode}`
 * `{item_name}` `{category}` `{date}` `{index}`. The `.png` extension is appended by the
 * caller, never baked into the pattern — otherwise a user typing `label.png` as their pattern
 * ends up with `label.png.png`.
 */

export type FilenameToken =
  | 'sku'
  | 'barcode'
  | 'item_name'
  | 'category'
  | 'date'
  | 'index'

export const FILENAME_TOKENS: readonly FilenameToken[] = [
  'sku',
  'barcode',
  'item_name',
  'category',
  'date',
  'index',
]

export const DEFAULT_FILENAME_PATTERN = '{sku}_{barcode}_{item_name}'

export interface FilenameTokenValues {
  sku?: string
  barcode?: string
  item_name?: string
  category?: string
  /** `yyyy-MM-dd`, supplied by the caller (usually "today"). */
  date?: string
  /** 1-based position within the batch. */
  index?: number
}

const TOKEN_PATTERN = /\{(\w+)\}/g

/**
 * ASCII-safe filename stem. macOS ships an Info-ZIP `unzip` old enough to ignore the archive's
 * UTF-8-filename flag and refuse to extract, so a Lao item name inside a ZIP entry is a coin
 * flip. Transliteration throws away the real name — `labels.csv` carries
 * it back, keyed by this stem.
 */
export function asciiStem(value: string, maxLength = 40): string {
  return value
    .normalize('NFKD')
    .replace(/[^ -~]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, maxLength)
}

/**
 * Resolves a filename pattern against one label's token values, sans extension. Unknown/empty
 * tokens resolve to nothing rather than throwing — the live filename preview in the naming
 * section is what actually catches an operator's typo, not an exception mid-export.
 */
export function resolveFilenamePattern(
  pattern: string,
  values: FilenameTokenValues,
  fallbackId: string
): string {
  const raw = pattern.replace(TOKEN_PATTERN, (_match, token: string) => {
    switch (token) {
      case 'sku':
        return values.sku ?? ''
      case 'barcode':
        return values.barcode ?? ''
      case 'item_name':
        return values.item_name ?? ''
      case 'category':
        return values.category ?? ''
      case 'date':
        return values.date ?? ''
      case 'index':
        return values.index != null ? String(values.index) : ''
      default:
        return ''
    }
  })

  const stem = asciiStem(raw, 100)
  if (stem !== '') return stem
  const fallback = asciiStem(fallbackId, 100)
  return fallback !== '' ? fallback : 'label'
}

/**
 * Disambiguates a stem against every stem already placed in an archive. Must run at
 * ZIP-ASSEMBLY time, not per-label: uniqueness is a property of the whole archive (two items
 * sharing a SKU resolve to the same stem), and `createZip` itself does not dedupe entry names —
 * a silent second write wins over the first on extraction.
 */
export function uniqueFilename(
  stem: string,
  used: Map<string, number>
): string {
  const count = used.get(stem) ?? 0
  used.set(stem, count + 1)
  return count === 0 ? stem : `${stem}-${count + 1}`
}
