/**
 * English source bundle for the platform organizations module. Also the canonical
 * shape: the `lo` bundle is typed as `OrganizationI18nBundle` so a missing or
 * extra key fails typecheck rather than silently falling back to English at runtime.
 * Merged into the global `translation` namespace at startup by `core/i18n/register-all`, so all
 * keys live under `organization.*` (e.g. t('organization.logo.title')).
 */
export const en = {
  organization: {
    page: {
      eyebrow: 'Workspace',
      title: 'Organization',
      description: 'Your business identity, regional defaults and tax details.',
      noAccess:
        'You need the “manage organization” permission to view this page.',
      saved: 'Organization updated',
      saveFailed: 'Could not save your changes',
    },
    form: {
      save: 'Save changes',
      cancel: 'Cancel',
      sectionIdentity: 'Identity',
      sectionIdentityDesc: 'How your business appears across the app.',
      sectionRegional: 'Regional defaults',
      sectionRegionalDesc:
        'The timezone your day is cut on, and the language your dates and numbers are formatted in.',
      sectionBilling: 'Tax & billing',
      sectionBillingDesc:
        'Your tax rate and billing details, applied across all your branches.',
      sectionLocked: 'Account details',
      sectionLockedDesc:
        'Set when your workspace was created. Contact support to change any of these.',
      name: 'Business name',
      nameHint: 'The name your team and customers see.',
      legalName: 'Registered legal name',
      legalNameHint:
        'As it appears on your business registration. Leave empty to use the business name.',
      brandColor: 'Brand colour',
      brandColorHint: 'Tints your dashboard header and printed documents.',
      timezone: 'Timezone',
      timezoneHint: 'Every report and daily total is cut on this timezone.',
      locale: 'Language & number format',
      localeHint:
        'Default formatting for dates, numbers and printed documents.',
      vatRate: 'VAT rate',
      vatRateTooltip: 'The single rate applied across all your branches.',
      vatRateLabelHelper: 'Set 0% if tax-exempt',
      vatRateHint: 'Applies as soon as you save.',
      pricesIncludeVat: 'Prices include VAT',
      pricesIncludeVatHint:
        'On: your prices already contain VAT. Off: VAT is added on top of your prices.',
      pricesIncludeVatGross: 'Gross pricing active',
      pricesIncludeVatNet: 'Net pricing',
      displayExample: 'Display example',
      displayExampleInclusive: 'Item {{price}} (includes {{vat}} VAT)',
      displayExampleAdditive: 'Item {{price}} + {{vat}} VAT = {{total}}',
      vatId: 'VAT / Tax ID',
      vatIdLabelHelper: 'Printed on invoice footers',
      vatIdHint: 'Your official tax registration number, if you have one.',
      vatIdSaved: 'Saved',
      billingEmail: 'Billing email',
      billingEmailLabelHelper: 'For billing correspondence',
      billingEmailHint:
        'The address used for billing correspondence. Defaults to the owner’s email.',
      slug: 'Workspace handle',
      currency: 'Base currency',
      currencyLockedNote:
        'Locked. Every amount is stored as a whole number in this currency, so changing it would reinterpret every stored amount. Contact support if you need it changed.',
      supportTier: 'Support tier',
      status: 'Account status',
      createdAt: 'Created',
      none: '—',
      errName: 'Organization name is required',
      errNameMax: 'Keep the name under 120 characters',
      errLegalMax: 'Keep the legal name under 200 characters',
      errBrandColor: 'Use a 6-digit hex colour, e.g. #f54a00',
      errTimezone: 'Timezone is required',
      errLocale: 'Language & format is required',
      errVatId: 'Keep the VAT ID under 80 characters',
      errBillingEmail: 'Enter a valid email address',
    },
    logo: {
      title: 'Organization logo',
      description:
        'Shown on your dashboard and across the app. Square images look best.',
      edit: 'Change logo',
      current: 'Current logo',
      empty: 'No logo yet',
      upload: 'Upload image',
      replace: 'Replace image',
      remove: 'Remove',
      hint: 'PNG, JPG, WEBP, AVIF or HEIC — up to {{size}}.',
      uploaded: 'Logo updated',
      removed: 'Logo removed',
      uploadFailed: 'Could not upload the logo',
      removeFailed: 'Could not remove the logo',
      close: 'Done',
    },
    settings: {
      eyebrow: 'Workspace',
      pageTitle: 'Settings',
      pageDescription:
        'Your business identity, regional defaults, tax details and languages.',
      filterPlaceholder: 'Filter sections…',
      filterEmpty: 'No sections match your filter.',
      unsaved: 'You have unsaved changes',
      fixErrors: 'Fix the highlighted fields before saving',
      languageAutoSave: 'Changes here are saved automatically.',
      loadErrorTitle: 'Could not load your settings',
      loadErrorMessage:
        'Something went wrong loading your organization. Please try again.',
      retry: 'Try again',
      nav: {
        general: {
          label: 'General',
          caption: 'Identity & branding',
          keywords: 'name legal brand color logo identity',
        },
        regional: {
          label: 'Regional defaults',
          caption: 'Timezone & formats',
          keywords: 'timezone locale language format region',
        },
        billing: {
          label: 'Tax & billing',
          caption: 'VAT & invoices',
          keywords: 'vat tax billing invoice email',
        },
        account: {
          label: 'Account details',
          caption: 'Workspace facts',
          keywords: 'account support status slug currency created',
        },
        language: {
          label: 'Language',
          caption: 'Interface & content',
          keywords: 'language interface content translation locale',
        },
      },
      status: {
        billing: 'VAT {{percent}}% · {{mode}}',
        billingInclusive: 'inclusive',
        billingAdditive: 'additive',
        language: '{{ui}} interface · {{content}} content',
      },
    },
  },
}

export type OrganizationI18nBundle = typeof en
