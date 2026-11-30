/**
 * Shared entity type names, merged into the global `translation` namespace by
 * `core/i18n/register-all` and resolved as `entity.*` — one singular label per
 * `AUDIT_ENTITY` value (`nafri-backend/src/common/audit/audit-entities.ts`), which is what a
 * global-search result's `type_label_key` (`entity.product`, `entity.sale_order`, …) resolves
 * against.
 *
 * Values are copied VERBATIM from `modules/activity/i18n/*.ts`'s `modules.activity.entity.*`
 * block (both locales already exist there, keyed by the exact same vocabulary) — this is
 * a lossless copy, not a fresh translation job. Migrating Activity onto this shared bundle
 * instead is a follow-up, deliberately out of scope here.
 *
 * `_one`/`_other` are declared where a count-aware label would be needed elsewhere; entity
 * names themselves have no plural form, so none are declared here.
 */
export const en = {
  entity: {
    organization: 'Organization',
    organization_member: 'Team member',
    user: 'User',
    role: 'Role',
    policy: 'Policy',
    branch: 'Branch',
    session: 'Sign-in',
    setting: 'Setting',
    api_key: 'API key',
    org_currency: 'Currency',
    customer: 'Customer',
  },
}

export type EntityI18nBundle = typeof en
