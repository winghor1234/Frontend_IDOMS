import { History, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'

/**
 * Day one and "your filters matched nothing" are different problems and get different
 * answers. The first says what will appear here and when to come back; the second offers
 * the two ways out — widen, or start over — because a dead end with no exit is what makes
 * people stop trusting a filter bar.
 */
export function ActivityFirstRun() {
  const { t } = useTranslation()
  return (
    <div className="border-border/60 border-t p-10">
      <EmptyState
        icon={<History className="size-10" aria-hidden />}
        title={t('modules.activity.empty.firstRunTitle')}
        description={t('modules.activity.empty.firstRunBody')}
      />
    </div>
  )
}

export function ActivityNoResults({
  onWiden,
  onStartOver,
}: {
  onWiden: () => void
  onStartOver: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="border-border/60 border-t p-10">
      <EmptyState
        icon={<Search className="size-10" aria-hidden />}
        title={t('modules.activity.empty.noResultsTitle')}
        description={t('modules.activity.empty.noResultsBody')}
      />
      <div className="mt-4 flex justify-center gap-2">
        <Button size="sm" onClick={onWiden}>
          {t('modules.activity.empty.widen')}
        </Button>
        <Button size="sm" variant="ghost" onClick={onStartOver}>
          {t('modules.activity.empty.startOver')}
        </Button>
      </div>
    </div>
  )
}
