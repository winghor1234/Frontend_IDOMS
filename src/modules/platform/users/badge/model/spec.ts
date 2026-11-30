import type { BarcodeDomainSpec } from '@/shared/barcode'

/** Staff badges' own key — never shared with another domain's saved label config. */
export const STAFF_BADGE_LABEL_STORAGE_KEY = 'nafri.staff-badge-label'

/**
 * Staff badges' contribution to the shared barcode-export UI (`@/shared/barcode`).
 *
 * A staff member has no `unit` or `price` — those fields are left out of `supportedFields`
 * entirely (rather than left in and printed blank) per the domain-spec contract. `sku` carries
 * the org's own `staff_id` and `category` carries the job title, so the printed card reads
 * "Name / Staff ID / Title" instead of a product-shaped label.
 *
 * `fieldCopy.category` re-words the shared "Category badge" copy, which would otherwise talk
 * about a product category on a card that prints a job title.
 */
export const STAFF_BADGE_SPEC: BarcodeDomainSpec = {
  id: 'staff-badge',
  permission: 'platform.users.barcode',
  storageKey: STAFF_BADGE_LABEL_STORAGE_KEY,
  archiveNamePrefix: 'staff-badges',
  supportedFields: ['name', 'sku', 'barcode', 'category'],
  defaultFields: ['name', 'sku', 'barcode', 'category'],
  fieldCopy: {
    category: {
      label: 'users.detail.badge.export.field.category.label',
      hint: 'users.detail.badge.export.field.category.hint',
    },
  },
  copy: {
    dialogTitle: 'users.detail.badge.export.dialogTitle',
    dialogSubtitle: 'users.detail.badge.export.dialogSubtitle',
    exportPng: 'users.detail.badge.export.exportPng',
    editBarcode: 'users.detail.badge.export.editBarcode',
    copyBarcode: 'users.detail.badge.export.copyBarcode',
    customize: 'users.detail.badge.export.customize',
    needsPermission: 'users.detail.badge.export.needsPermission',
    noBarcode: 'users.detail.badge.export.noBarcode',
    downloadStarted: 'users.detail.badge.export.downloadStarted',
    downloadFailed: 'users.detail.badge.export.downloadFailed',
    nothingSelected: 'users.detail.badge.export.nothingSelected',
  },
}
