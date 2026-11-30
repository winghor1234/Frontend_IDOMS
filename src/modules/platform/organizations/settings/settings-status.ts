import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useLanguagesQuery } from '@/modules/platform/languages/api/queries'
import type { PlatformOrganization } from '@/modules/platform/organizations/api/queries'
import type { OrganizationFormValues } from '@/modules/platform/organizations/model/schema'
import {
  bpsToPercent,
  coerceBps,
} from '@/shared/components/form/fields/FormPercentBps'
import type { SettingsSectionId } from './sections'

/**
 * "VAT {{percent}}% · {{mode}}" — read live off the form so it agrees with whatever
 * the operator is mid-editing. Shared by the nav rail's per-section status line and
 * the Tax & billing card's own header badge, so the two summaries can't drift apart.
 */
export function useBillingStatusLine(): string {
  const { t } = useTranslation()
  const { control } = useFormContext<OrganizationFormValues>()
  const vatRateBps = useWatch({ control, name: 'vat_rate_bps' })
  const pricesIncludeVat = useWatch({ control, name: 'prices_include_vat' })

  return t('organization.settings.status.billing', {
    percent: bpsToPercent(coerceBps(vatRateBps)),
    mode: pricesIncludeVat
      ? t('organization.settings.status.billingInclusive')
      : t('organization.settings.status.billingAdditive'),
  })
}

/**
 * One short line per nav row, so the whole workspace configuration is legible without
 * clicking through every tab — "VAT 7% · inclusive" beats having to open Tax &
 * billing to find out. A section with nothing worth summarizing (or whose current form
 * value can't be read from here) is simply absent from the returned map; the nav rail
 * renders no badge for it.
 *
 * Reads the LIVE form via `useWatch` (unlike the hero badge, which intentionally reads the
 * saved `org` — see organization-hero.tsx) because a status line next to the nav is exactly
 * the place an operator expects to see their in-progress edit reflected immediately.
 */
export function useSettingsStatus(
  org: PlatformOrganization | undefined
): Partial<Record<SettingsSectionId, string>> {
  const { t } = useTranslation()
  const billingStatusLine = useBillingStatusLine()

  const { data: languagesList } = useLanguagesQuery()

  const status: Partial<Record<SettingsSectionId, string>> = {}

  status.billing = billingStatusLine

  if (org?.status) {
    status.account = org.status
  }

  if (languagesList) {
    const uiCount = languagesList.languages.filter((l) => l.ui_enabled).length
    const contentCount = languagesList.languages.filter((l) => l.enabled).length
    status.language = t('organization.settings.status.language', {
      ui: uiCount,
      content: contentCount,
    })
  }

  return status
}
