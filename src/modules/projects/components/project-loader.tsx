import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useProjectQuery } from '../api/queries'
import type { ProjectDetail } from '../model/types'

/** Loads one project; shows loading / not found, then renders `children` with it. */
export function ProjectLoader({
  id,
  children,
}: {
  id: string
  children: (p: ProjectDetail) => React.ReactNode
}) {
  const { t } = useTranslation()
  const { data, isLoading, isError, refetch } = useProjectQuery(id)
  if (isLoading) return <LoadingState />
  if (isError || !data)
    return (
      <EmptyState
        title={t('modules.common.notFound')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )
  return <>{children(data)}</>
}
