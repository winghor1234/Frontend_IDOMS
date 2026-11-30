import { Building2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  FormColorPicker,
  FormInput,
  FormSectionCard,
} from '@/shared/components/form'

export function OrganizationIdentityCard() {
  const { t } = useTranslation()
  return (
    <FormSectionCard
      icon={<Building2 aria-hidden />}
      accent="brand"
      title={t('organization.form.sectionIdentity')}
      description={t('organization.form.sectionIdentityDesc')}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          name="name"
          label={t('organization.form.name')}
          hint={t('organization.form.nameHint')}
          requiredMark
        />
        <FormInput
          name="business_legal_name"
          label={t('organization.form.legalName')}
          hint={t('organization.form.legalNameHint')}
        />
      </div>
      <FormColorPicker
        name="brand_color"
        label={t('organization.form.brandColor')}
        hint={t('organization.form.brandColorHint')}
        className="mt-4 max-w-sm"
      />
    </FormSectionCard>
  )
}
