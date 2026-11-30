import { useTranslation } from 'react-i18next'

/** The muted "(optional)" suffix every optional label in the member form carries. */
export function Optional() {
  const { t } = useTranslation()
  return (
    <span className="font-normal text-muted-foreground">
      {t('users.form.optional')}
    </span>
  )
}
