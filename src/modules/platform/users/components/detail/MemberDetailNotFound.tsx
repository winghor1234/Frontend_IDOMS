import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'

export function MemberDetailNotFound() {
  const { t } = useTranslation()
  return (
    <EmptyState
      title={t('users.detail.notFoundTitle')}
      description={t('users.detail.notFoundDescription')}
      action={
        <Button asChild variant="outline" size="sm">
          <Link to="/platform/users">{t('users.detail.backToUsers')}</Link>
        </Button>
      }
    />
  )
}
