import { useTranslation } from 'react-i18next'

import { useLeaveGuard } from '@/shared/hooks/use-leave-guard'

export type ImportLeaveGuardArgs = {
  /** Rows edited in the review grid, not yet imported. */
  dirty: boolean
  /** A commit is in flight — it keeps running after the page unmounts, so the wording differs. */
  committing: boolean
}

/** Stop an in-progress import being thrown away by a stray click. See {@link useLeaveGuard}. */
export function useImportLeaveGuard({
  dirty,
  committing,
}: ImportLeaveGuardArgs): void {
  const { t } = useTranslation()

  useLeaveGuard({
    when: dirty || committing,
    tone: committing ? 'warning' : 'destructive',
    title: committing
      ? t('import.leaveGuard.committing.title')
      : t('import.leaveGuard.title'),
    description: committing
      ? t('import.leaveGuard.committing.description')
      : t('import.leaveGuard.description'),
    confirmLabel: committing
      ? t('import.leaveGuard.committing.confirm')
      : t('import.leaveGuard.confirm'),
  })
}
