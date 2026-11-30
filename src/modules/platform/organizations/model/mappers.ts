import type { PlatformOrganization } from '../api/queries'
import { OrganizationFormSchema, type OrganizationFormValues } from './schema'

/**
 * The PATCH body. Mirrors `updateOrganizationSchema` on the backend — `currency_code`,
 * `slug`, `status` and `support_tier` are absent from BOTH ends, which is the point.
 */
export interface OrganizationApiPayload {
  name: string
  business_legal_name: string | null
  brand_color: string | null
  timezone: string
  locale: string
  vat_rate_bps: number
  prices_include_vat: boolean
  vat_id: string | null
  billing_email: string | null
}

/** '' from an emptied input is a CLEAR, and the column stores null — never "". */
const nullableString = (value: string | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function mapOrganizationToForm(
  org?: PlatformOrganization
): OrganizationFormValues {
  return {
    name: org?.name ?? '',
    business_legal_name: org?.business_legal_name ?? '',
    brand_color: org?.brand_color ?? '',
    // The server column defaults are the right fallbacks — a real org row always has
    // both, so these only ever cover the pre-load render.
    timezone: org?.timezone || 'UTC',
    locale: org?.locale || 'en-US',
    vat_rate_bps: org?.vat_rate_bps ?? 0,
    prices_include_vat: org?.prices_include_vat ?? true,
    vat_id: org?.vat_id ?? '',
    billing_email: org?.billing_email ?? '',
  }
}

/**
 * Every field, every save — deliberately not a client-side diff. The backend
 * already diffs before/after to build the audit entry, so an unchanged field records
 * nothing; a second diff implementation here would only add a way for the two to
 * disagree about what changed.
 */
export function toOrganizationApiPayload(
  values: OrganizationFormValues
): OrganizationApiPayload {
  const parsed = OrganizationFormSchema.parse(values)
  return {
    name: parsed.name,
    business_legal_name: nullableString(parsed.business_legal_name),
    brand_color: nullableString(parsed.brand_color),
    timezone: parsed.timezone,
    locale: parsed.locale,
    vat_rate_bps: parsed.vat_rate_bps,
    prices_include_vat: parsed.prices_include_vat,
    vat_id: nullableString(parsed.vat_id),
    billing_email: nullableString(parsed.billing_email),
  }
}
