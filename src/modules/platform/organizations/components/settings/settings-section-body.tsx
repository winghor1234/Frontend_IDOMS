import { useTranslation } from 'react-i18next'
import { LanguagesSection } from '@/modules/platform/languages/components/languages-section'
import type { PlatformOrganization } from '@/modules/platform/organizations/api/queries'
import { OrganizationBillingCard } from '@/modules/platform/organizations/components/editor/organization-billing-card'
import { OrganizationIdentityCard } from '@/modules/platform/organizations/components/editor/organization-identity-card'
import { OrganizationLockedCard } from '@/modules/platform/organizations/components/editor/organization-locked-card'
import { OrganizationRegionalCard } from '@/modules/platform/organizations/components/editor/organization-regional-card'
import type { SettingsSectionId } from '@/modules/platform/organizations/settings/sections'

interface SettingsSectionBodyProps {
  section: SettingsSectionId
  org: PlatformOrganization
}

/**
 * One card per tab. Every card reads the form via `useFormContext`, so this switch is purely
 * compositional.
 */
export function SettingsSectionBody({
  section,
  org,
}: SettingsSectionBodyProps) {
  switch (section) {
    case 'general':
      return <OrganizationIdentityCard />
    case 'regional':
      return <OrganizationRegionalCard />
    case 'billing':
      return <OrganizationBillingCard />
    case 'account':
      return <OrganizationLockedCard org={org} />
    case 'language':
      return <LanguageSectionTab />
  }
}

function LanguageSectionTab() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3">
      <LanguagesSection />
      <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
        {t('organization.settings.languageAutoSave')}
      </p>
    </div>
  )
}
