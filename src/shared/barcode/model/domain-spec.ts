import {
  DEFAULT_BARCODE_LABEL_CONFIG,
  loadBarcodeLabelConfig,
  sanitizeFieldsFor,
} from '../label-config-storage'
import {
  BARCODE_LABEL_FIELD_ORDER,
  type BarcodeLabelConfig,
  type BarcodeLabelField,
} from '../types'

/** The two `barcodeExport.field.<f>.*` leaves a domain may re-word. */
export type BarcodeFieldCopyPart = 'label' | 'hint'

/**
 * Per-domain re-wording of the field picker. Values are FULL i18n keys, not strings — plural
 * resolution, interpolation and locale switching all stay inside i18next.
 *
 * Resolved with the shared `barcodeExport.field.*` key as a fallback (see
 * `barcodeFieldCopyKeys`), so a partial map is legal and a typo degrades to the shared copy
 * rather than printing a raw dotted path on a label dialog.
 */
export type BarcodeFieldCopy = Partial<
  Record<BarcodeLabelField, Partial<Record<BarcodeFieldCopyPart, string>>>
>

/**
 * The i18n keys the shared `barcodeExport.*` bundle cannot own, because they name the domain's
 * own noun — "12 staff members selected" vs. "12 items selected".
 *
 * Keys rather than resolved strings: `dialogTitle`/`dialogSubtitle` take `{{count}}` and need
 * i18next's own `_one`/`_other` plural resolution at render time.
 */
export interface BarcodeDomainCopyKeys {
  /** Plural — needs `_one`/`_other`. Called as `t(key, { count })`. */
  dialogTitle: string
  /** Plural — needs `_one`/`_other`. Called as `t(key, { count })`. */
  dialogSubtitle: string
  /** Split-button main action label, and the row menu's export item. */
  exportPng: string
  /** Row-menu item that opens this domain's barcode edit dialog. */
  editBarcode: string
  /** Row-menu item that copies the barcode value to the clipboard. */
  copyBarcode: string
  /** Split-button dropdown item that opens the dialog in single-item mode. */
  customize: string
  /** Tooltip shown when `useCan(spec.permission)` is false. */
  needsPermission: string
  /** Tooltip / toast when the item carries no barcode value at all. */
  noBarcode: string
  downloadStarted: string
  downloadFailed: string
  /** Bulk ZIP requested with zero renderable labels. */
  nothingSelected: string
}

/**
 * Everything one adopting module contributes to the shared barcode-export UI.
 *
 * Declare it as a MODULE-LEVEL `const`, never an inline object literal at a call site: the
 * hooks below key their effects on `spec.storageKey` (a primitive) rather than on `spec`
 * precisely because of this, but a fresh spec object per render still churns every
 * `useCallback` beneath it.
 */
export interface BarcodeDomainSpec {
  /** Stable slug for keys and test ids. Not user-visible. */
  id: string
  /**
   * The `useCan()` argument. `useCan` takes a free-form string and fails CLOSED on a typo,
   * silently, so check each code against the backend catalog in `src/config/permissions.ts`.
   */
  permission: string
  /**
   * localStorage key for this domain's saved config. Never shared between domains — and never
   * reworded once shipped, since changing it orphans every user's saved preference.
   */
  storageKey: string
  /** Archive is named `<prefix>-<yyyy-MM-dd>.zip`. */
  archiveNamePrefix: string
  /**
   * The fields this domain can actually populate. The picker renders ONLY these, and anything
   * outside the set is stripped from a saved `config.fields` on load — a field a domain cannot
   * fill must be HIDDEN, not offered and then printed blank.
   *
   * Should always contain `'barcode'`: that field is the human-readable digit row under the
   * symbol, not the symbol itself, and every domain has one.
   */
  supportedFields: readonly BarcodeLabelField[]
  /**
   * Ticked on first use and after "Reset defaults". MUST be a subset of `supportedFields`;
   * `defaultConfigFor` sanitises rather than throwing, so a violation degrades silently —
   * assert the subset relation in the spec's own unit test.
   */
  defaultFields: readonly BarcodeLabelField[]
  copy: BarcodeDomainCopyKeys
  fieldCopy?: BarcodeFieldCopy
}

/**
 * The key list to hand `t()`. i18next accepts an array and resolves the FIRST key that exists,
 * so an override that was mistyped or not yet translated falls through to the shared copy
 * instead of rendering `modules.users.barcode.field.pryce.label` on screen.
 *
 * That fallback is the real guard here: `i18n-key-usage.test.ts` only scans literal `t('…')`
 * call sites, so it cannot see keys that arrive through a spec object.
 */
export function barcodeFieldCopyKeys(
  fieldCopy: BarcodeFieldCopy | undefined,
  field: BarcodeLabelField,
  part: BarcodeFieldCopyPart
): string[] {
  const shared = `barcodeExport.field.${field}.${part}`
  const override = fieldCopy?.[field]?.[part]
  return override ? [override, shared] : [shared]
}

/** The fields the picker shows for this domain, in print order. */
export function visibleFieldsFor(
  spec: Pick<BarcodeDomainSpec, 'supportedFields'>
): BarcodeLabelField[] {
  return BARCODE_LABEL_FIELD_ORDER.filter((f) =>
    spec.supportedFields.includes(f)
  )
}

/** This domain's pristine config: the shared default with a domain-specific field set. */
export function defaultConfigFor(spec: BarcodeDomainSpec): BarcodeLabelConfig {
  return {
    ...DEFAULT_BARCODE_LABEL_CONFIG,
    fields: sanitizeFieldsFor(spec.defaultFields, spec.supportedFields),
  }
}

/**
 * This domain's saved config, twice-filtered:
 *
 *   1. `loadBarcodeLabelConfig` falls back PER FIELD to `defaultConfigFor(spec)`, so an absent
 *      or corrupt blob yields the domain's OWN default field set, not the shared one.
 *   2. `sanitizeFieldsFor` then strips any field the domain does not support. This is the
 *      stale-blob case: a saved `['name','sku','price']` read under a domain with no SKU
 *      becomes `['name','price']`. A no-op on a fresh load, since step 1 already sanitised.
 *
 * The stripped value is NOT written back — see `sanitizeFieldsFor`'s note on resurrecting a
 * preference when `supportedFields` later grows.
 */
export function loadConfigFor(spec: BarcodeDomainSpec): BarcodeLabelConfig {
  const loaded = loadBarcodeLabelConfig(spec.storageKey, defaultConfigFor(spec))
  return {
    ...loaded,
    fields: sanitizeFieldsFor(loaded.fields, spec.supportedFields),
  }
}
