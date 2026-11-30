import { Globe } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  FormInfiniteCombobox,
  FormSectionCard,
  FormSelect,
  staticComboboxSource,
} from '@/shared/components/form'

import {
  ORGANIZATION_LOCALE_OPTIONS,
  timezoneOptions,
} from '../../model/options'

export function OrganizationRegionalCard() {
  const { t } = useTranslation()
  // ~400 zones — searchable rather than a scroll of raw <option>s. The options are
  // synchronous, so the queryKey needs no readiness token.
  const zones = useMemo(() => staticComboboxSource(timezoneOptions()), [])

  return (
    <FormSectionCard
      icon={<Globe aria-hidden />}
      accent="sky"
      title={t('organization.form.sectionRegional')}
      description={t('organization.form.sectionRegionalDesc')}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormInfiniteCombobox
          name="timezone"
          queryKey={['organization-timezones']}
          label={t('organization.form.timezone')}
          hint={t('organization.form.timezoneHint')}
          requiredMark
          {...zones}
        />
        <FormSelect
          name="locale"
          label={t('organization.form.locale')}
          hint={t('organization.form.localeHint')}
          options={ORGANIZATION_LOCALE_OPTIONS}
          requiredMark
        />
      </div>
    </FormSectionCard>
  )
}
