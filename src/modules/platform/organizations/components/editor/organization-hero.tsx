import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { PageHero } from '@/shared/components/layout/page-hero'
import { Badge } from '@/shared/components/ui/badge'

import type { PlatformOrganization } from '../../api/queries'
import type { OrganizationFormValues } from '../../model/schema'
import { OrganizationLogoDialog } from '../organization-logo-dialog'

/**
 * The same hero the dashboard shows, wired to the live form state.
 *
 * The brand band re-tints as the colour is picked, before anything is saved — a brand
 * colour is only judgeable at the size it actually renders, and a swatch beside a text
 * input is not that size.
 *
 * The logo keeps its own immediate-write dialog rather than joining this form: it is a
 * multipart upload against a separate endpoint with its own storage-key lifecycle, and
 * its own permission (`platform.branding.manage`).
 */
export function OrganizationHero({ org }: { org: PlatformOrganization }) {
  const { t } = useTranslation()
  const { control } = useFormContext<OrganizationFormValues>()
  const canEditLogo = useCan('platform.branding.manage')
  const [logoOpen, setLogoOpen] = useState(false)

  const brandColor = useWatch({ control, name: 'brand_color' })
  const name = useWatch({ control, name: 'name' })

  const title = name?.trim() || org.name

  return (
    <>
      <PageHero
        title={title}
        subtitle={t('organization.page.eyebrow')}
        description={org.business_legal_name ?? undefined}
        brandColor={brandColor || org.brand_color}
        logoUrl={org.logo_url}
        fallbackInitial={title.slice(0, 1)}
        onEditLogo={canEditLogo ? () => setLogoOpen(true) : undefined}
        editLogoLabel={t('organization.logo.edit')}
        badges={
          <Badge variant="outline">
            {org.currency_code} · {org.timezone}
          </Badge>
        }
      />
      {canEditLogo && (
        <OrganizationLogoDialog
          open={logoOpen}
          onOpenChange={setLogoOpen}
          logoUrl={org.logo_url}
          fallbackInitial={title.slice(0, 1)}
        />
      )}
    </>
  )
}
