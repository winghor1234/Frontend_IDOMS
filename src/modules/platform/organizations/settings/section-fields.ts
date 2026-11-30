import type { FieldErrors } from 'react-hook-form'

import type { OrganizationFormValues } from '@/modules/platform/organizations/model/schema'
import { SETTINGS_SECTIONS, type SettingsSectionId } from './sections'

/**
 * Top-level form fields each tab owns. Drives the nav rail's dirty/error dots — a section
 * not visible right now still needs a way to say "something changed in here" or "this
 * won't pass validation".
 *
 * `account` and `language` are intentionally empty: Account is read-only (no form fields),
 * and Language is instant-save outside this form entirely.
 */
export const SECTION_FIELDS: Record<
  SettingsSectionId,
  ReadonlyArray<keyof OrganizationFormValues>
> = {
  general: ['name', 'business_legal_name', 'brand_color'],
  regional: ['timezone', 'locale'],
  billing: ['vat_rate_bps', 'vat_id', 'prices_include_vat', 'billing_email'],
  account: [],
  language: [],
}

/**
 * `dirtyFields`/`touchedFields` mirror the form shape, so a nested object field shows up as a
 * tree of booleans, not a single boolean — `dirtyFields.address` is `{ city: true }`, not
 * `true`, once only one nested field has changed. This walks that tree looking for any `true`
 * leaf, mirroring the recursive shape of
 * `shared/components/form/flatten-field-errors.ts`.
 */
export function hasTruthyLeaf(node: unknown): boolean {
  if (node === true) return true
  if (!node || typeof node !== 'object') return false
  return Object.values(node as Record<string, unknown>).some(hasTruthyLeaf)
}

/**
 * True when any field owned by this section is dirty (edited-but-not-saved) or touched.
 * Used for the nav rail's dot color (destructive on error takes precedence over this).
 */
export function sectionIsDirty(
  sectionId: SettingsSectionId,
  dirtyFields: Partial<Record<keyof OrganizationFormValues, unknown>>
): boolean {
  return SECTION_FIELDS[sectionId].some((field) =>
    hasTruthyLeaf(dirtyFields[field])
  )
}

/** True when any field owned by this section currently fails validation. */
export function sectionHasError(
  sectionId: SettingsSectionId,
  errors: FieldErrors<OrganizationFormValues>
): boolean {
  return SECTION_FIELDS[sectionId].some((field) => Boolean(errors[field]))
}

/**
 * The first section (in nav order) that owns a failing field — where an invalid Save
 * should navigate to, since the section actually showing the error is otherwise
 * unreachable without hunting through every tab.
 */
export function firstSectionWithError(
  errors: FieldErrors<OrganizationFormValues>
): SettingsSectionId | null {
  for (const section of SETTINGS_SECTIONS) {
    if (sectionHasError(section.id, errors)) return section.id
  }
  return null
}
