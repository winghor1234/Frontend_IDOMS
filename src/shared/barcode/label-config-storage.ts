import { DEFAULT_FILENAME_PATTERN } from './label-filename'
import {
  CUSTOM_SIZE_BOUNDS_MM,
  DEFAULT_BARCODE_LABEL_DPI,
  DEFAULT_BARCODE_LABEL_SIZE,
} from './label-sizes'
import {
  BARCODE_LABEL_FIELD_ORDER,
  type BarcodeLabelConfig,
  type BarcodeLabelField,
} from './types'

export const DEFAULT_BARCODE_LABEL_CONFIG: BarcodeLabelConfig = {
  size: DEFAULT_BARCODE_LABEL_SIZE,
  customWidthMm: 60,
  customHeightMm: 40,
  dpi: DEFAULT_BARCODE_LABEL_DPI,
  symbology: 'AUTO',
  fields: ['name', 'sku', 'barcode', 'category', 'price'],
  background: 'white',
  fallbackToCode128: true,
  filenamePattern: DEFAULT_FILENAME_PATTERN,
}

const SIZE_IDS = new Set([
  'L100x60',
  'L60x40',
  'L50x30',
  'L40x25',
  'L35x25',
  'CUSTOM',
])
const SYMBOLOGIES = new Set([
  'AUTO',
  'EAN13',
  'EAN8',
  'UPCA',
  'UPCE',
  'CODE128',
  'CODE39',
  'ITF',
])
const DPI_VALUES = new Set([203, 300, 600])

function isFiniteInRange(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
}

function isValidFields(v: unknown): v is BarcodeLabelField[] {
  return (
    Array.isArray(v) &&
    v.every((f): f is BarcodeLabelField =>
      BARCODE_LABEL_FIELD_ORDER.includes(f as BarcodeLabelField)
    )
  )
}

function isSizeId(v: unknown): v is BarcodeLabelConfig['size'] {
  return typeof v === 'string' && SIZE_IDS.has(v)
}

function isDpiValue(v: unknown): v is BarcodeLabelConfig['dpi'] {
  return typeof v === 'number' && DPI_VALUES.has(v)
}

function isSymbologyValue(v: unknown): v is BarcodeLabelConfig['symbology'] {
  return typeof v === 'string' && SYMBOLOGIES.has(v)
}

function isBackgroundValue(v: unknown): v is BarcodeLabelConfig['background'] {
  return v === 'white' || v === 'transparent'
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== ''
}

/**
 * Canonical, domain-filtered field list. Re-sorts to `BARCODE_LABEL_FIELD_ORDER` — the array's
 * ORDER is what the renderer prints, so a hand-edited or older blob storing them in another
 * order must not silently change the label layout — and drops anything outside `supported`.
 *
 * The same invariant `BarcodeFieldsSection`'s toggle enforces on every click, centralised so
 * load-time and click-time cannot disagree. Callers deliberately do NOT write the sanitised
 * value back: if a domain's `supportedFields` later grows (a domain gaining a hydrated branch
 * name, say), the user's old preference for that field is resurrected rather than already lost.
 */
export function sanitizeFieldsFor(
  fields: readonly BarcodeLabelField[],
  supported: readonly BarcodeLabelField[]
): BarcodeLabelField[] {
  const allowed = new Set(supported)
  return BARCODE_LABEL_FIELD_ORDER.filter(
    (f) => allowed.has(f) && fields.includes(f)
  )
}

/** `saved` wins only when `valid` proves its shape — otherwise the field falls back to
 * `fallback`'s own value. Centralising this ternary is what keeps `loadBarcodeLabelConfig`
 * itself under the cognitive-complexity gate: nine inline `condition ? value : fallback`
 * expressions in one function body was the violation.
 *
 * A FACTORY rather than a fourth parameter purely so those nine call sites stay untouched —
 * `fallback` is fixed for the whole of one load. */
function makeWithFallback(fallback: BarcodeLabelConfig) {
  return function withFallback<K extends keyof BarcodeLabelConfig>(
    valid: boolean,
    saved: unknown,
    key: K
  ): BarcodeLabelConfig[K] {
    return valid ? (saved as BarcodeLabelConfig[K]) : fallback[key]
  }
}

/**
 * Reads a saved config, falling back PER FIELD so a partial or stale blob (an older build that
 * shipped fewer fields, a hand-edited value) degrades gracefully to the default for just that
 * field instead of rendering a label with `undefined` dimensions. The storage key is a
 * caller-supplied parameter rather than a module constant, so each adopting feature keeps its
 * own saved defaults instead of fighting over one blob.
 *
 * `fallback` is that feature's OWN pristine config (see `defaultConfigFor`), not the shared
 * one — a domain must not fall back to a field set containing a field it cannot fill. It
 * has to be threaded through here rather than applied by a wrapper afterwards: `isValidFields`
 * accepts `[]`, so "no saved blob" and "the user unticked every box" are indistinguishable to
 * anyone inspecting the RESULT, and only this function can still tell them apart.
 */
export function loadBarcodeLabelConfig(
  storageKey: string,
  fallback: BarcodeLabelConfig = DEFAULT_BARCODE_LABEL_CONFIG
): BarcodeLabelConfig {
  const withFallback = makeWithFallback(fallback)
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<BarcodeLabelConfig>
    const { min, max } = CUSTOM_SIZE_BOUNDS_MM

    return {
      size: withFallback(isSizeId(parsed.size), parsed.size, 'size'),
      customWidthMm: withFallback(
        isFiniteInRange(parsed.customWidthMm, min, max),
        parsed.customWidthMm,
        'customWidthMm'
      ),
      customHeightMm: withFallback(
        isFiniteInRange(parsed.customHeightMm, min, max),
        parsed.customHeightMm,
        'customHeightMm'
      ),
      dpi: withFallback(isDpiValue(parsed.dpi), parsed.dpi, 'dpi'),
      symbology: withFallback(
        isSymbologyValue(parsed.symbology),
        parsed.symbology,
        'symbology'
      ),
      fields: withFallback(
        isValidFields(parsed.fields),
        parsed.fields,
        'fields'
      ),
      background: withFallback(
        isBackgroundValue(parsed.background),
        parsed.background,
        'background'
      ),
      fallbackToCode128: withFallback(
        typeof parsed.fallbackToCode128 === 'boolean',
        parsed.fallbackToCode128,
        'fallbackToCode128'
      ),
      filenamePattern: withFallback(
        isNonEmptyString(parsed.filenamePattern),
        parsed.filenamePattern,
        'filenamePattern'
      ),
    }
  } catch {
    return fallback
  }
}

export function saveBarcodeLabelConfig(
  storageKey: string,
  config: BarcodeLabelConfig
): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(config))
  } catch {
    // Private-browsing / quota. The config still applies for this session.
  }
}
