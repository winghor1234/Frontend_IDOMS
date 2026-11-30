import { z } from 'zod'

type SchemaTranslator = (key: string) => string

/** English fallback so the schema is usable outside a React tree (tests, tooling). */
const defaultT: SchemaTranslator = (key) => {
  switch (key) {
    case 'organization.form.errName':
      return 'Organization name is required'
    case 'organization.form.errNameMax':
      return 'Keep the name under 120 characters'
    case 'organization.form.errLegalMax':
      return 'Keep the legal name under 200 characters'
    case 'organization.form.errBrandColor':
      return 'Use a 6-digit hex colour, e.g. #f54a00'
    case 'organization.form.errTimezone':
      return 'Timezone is required'
    case 'organization.form.errLocale':
      return 'Language & format is required'
    case 'organization.form.errVatId':
      return 'Keep the VAT ID under 80 characters'
    case 'organization.form.errBillingEmail':
      return 'Enter a valid email address'
    default:
      return key
  }
}

/** Empty is meaningful here — it is how the operator CLEARS an optional field. */
const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).default('')

/**
 * The organization profile form.
 *
 * `currency_code`, `slug`, `support_tier`, `status` and `created_at` are absent
 * ENTIRELY — not present-but-disabled. That is what makes `formState.isDirty`
 * trustworthy, and it makes it structurally impossible for a locked field to reach the
 * PATCH body. The page renders them as read-only facts instead.
 *
 * Built from `t` so error copy is localized; mirrors the branches editor's schema.
 */
export function buildOrganizationFormSchema(t: SchemaTranslator = defaultT) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, t('organization.form.errName'))
      .max(120, t('organization.form.errNameMax')),
    business_legal_name: optionalText(200, t('organization.form.errLegalMax')),
    // FormColorPicker emits '' for a cleared swatch and #rrggbb otherwise.
    brand_color: z
      .string()
      .trim()
      .regex(/^#[0-9a-f]{6}$/i, t('organization.form.errBrandColor'))
      .or(z.literal(''))
      .default(''),
    timezone: z.string().trim().min(1, t('organization.form.errTimezone')),
    locale: z.string().trim().min(1, t('organization.form.errLocale')),
    // FormPercentBps keeps BASIS POINTS in the field and shows percent in the input,
    // so this is already the integer the API wants — no conversion in the mapper.
    vat_rate_bps: z.coerce.number().int().min(0).max(10_000).default(0),
    prices_include_vat: z.boolean().default(true),
    vat_id: optionalText(80, t('organization.form.errVatId')),
    billing_email: z
      .string()
      .trim()
      .email(t('organization.form.errBillingEmail'))
      .or(z.literal(''))
      .default(''),
  })
}

export const OrganizationFormSchema = buildOrganizationFormSchema()
export type OrganizationFormValues = z.input<typeof OrganizationFormSchema>
