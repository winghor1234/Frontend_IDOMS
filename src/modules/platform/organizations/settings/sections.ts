import {
  Building2,
  Globe,
  Languages as LanguagesIcon,
  Lock,
  type LucideIcon,
  ReceiptText,
} from 'lucide-react'

import type { FormSectionAccent } from '@/shared/components/form/FormSectionCard'

/**
 * The tabs of the merged Settings page. Order here is the render order in the nav rail.
 */
export type SettingsSectionId =
  | 'general'
  | 'regional'
  | 'billing'
  | 'account'
  | 'language'

export interface SettingsSectionDef {
  id: SettingsSectionId
  /** i18n key for the nav row's title and the section card's own title. */
  labelKey: string
  /** i18n key for the one-line caption under the nav row label. */
  captionKey: string
  /** i18n key for a space-separated list of filter synonyms (translated per locale). */
  keywordsKey: string
  icon: LucideIcon
  accent: FormSectionAccent
  /** Renders a divider rule in the rail immediately above this row. */
  dividerBefore?: boolean
}

export const SETTINGS_SECTIONS: readonly SettingsSectionDef[] = [
  {
    id: 'general',
    labelKey: 'organization.settings.nav.general.label',
    captionKey: 'organization.settings.nav.general.caption',
    keywordsKey: 'organization.settings.nav.general.keywords',
    icon: Building2,
    accent: 'brand',
  },
  {
    id: 'regional',
    labelKey: 'organization.settings.nav.regional.label',
    captionKey: 'organization.settings.nav.regional.caption',
    keywordsKey: 'organization.settings.nav.regional.keywords',
    icon: Globe,
    accent: 'sky',
  },
  {
    id: 'billing',
    labelKey: 'organization.settings.nav.billing.label',
    captionKey: 'organization.settings.nav.billing.caption',
    keywordsKey: 'organization.settings.nav.billing.keywords',
    icon: ReceiptText,
    accent: 'amber',
  },
  {
    id: 'account',
    labelKey: 'organization.settings.nav.account.label',
    captionKey: 'organization.settings.nav.account.caption',
    keywordsKey: 'organization.settings.nav.account.keywords',
    icon: Lock,
    accent: 'violet',
  },
  {
    id: 'language',
    labelKey: 'organization.settings.nav.language.label',
    captionKey: 'organization.settings.nav.language.caption',
    keywordsKey: 'organization.settings.nav.language.keywords',
    icon: LanguagesIcon,
    accent: 'brand',
    dividerBefore: true,
  },
] as const

/** Where a bare `/platform/settings` and a healed bad slug both land. */
export const DEFAULT_SETTINGS_SECTION: SettingsSectionId = 'general'

const SECTION_IDS: ReadonlySet<string> = new Set(
  SETTINGS_SECTIONS.map((s) => s.id)
)

/**
 * Slugs retired by a section merge or rename heal here instead of falling through to the
 * default. Empty today; this is the seam a later merge/rename uses.
 */
const RETIRED_SECTIONS: Record<string, SettingsSectionId> = {}

export function isSettingsSectionId(value: string): value is SettingsSectionId {
  return SECTION_IDS.has(value)
}

/**
 * URL slug → section. A slug that never existed, or one retired by a later merge, heals to
 * the default rather than rendering an empty pane under the Settings chrome.
 */
export function resolveSectionSlug(slug: string): SettingsSectionId {
  if (isSettingsSectionId(slug)) return slug
  return RETIRED_SECTIONS[slug] ?? DEFAULT_SETTINGS_SECTION
}
