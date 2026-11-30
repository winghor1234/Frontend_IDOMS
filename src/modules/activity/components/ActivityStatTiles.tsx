import { useTranslation } from 'react-i18next'

import { StatCard } from '@/shared/components/ui/stat-card'

import type { ActivityStats } from '../model/types'

/**
 * The four tiles. They are computed under the SAME filters as the list below them —
 * tiles that count a different population than the list they sit above are worse than
 * no tiles at all.
 */
export function ActivityStatTiles({
  stats,
  isLoading,
}: {
  stats: ActivityStats | undefined
  isLoading: boolean
}) {
  const { t } = useTranslation()
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label={t('modules.activity.stats.today')}
        value={stats?.today ?? 0}
        isLoading={isLoading}
        accent="primary"
      />
      <StatCard
        label={t('modules.activity.stats.people')}
        value={stats?.actors ?? 0}
        isLoading={isLoading}
      />
      <StatCard
        label={t('modules.activity.stats.deletions')}
        value={stats?.deletions ?? 0}
        isLoading={isLoading}
        accent="danger"
      />
      <StatCard
        label={t('modules.activity.stats.needsAttention')}
        value={stats?.needs_attention ?? 0}
        isLoading={isLoading}
        accent="warning"
      />
    </div>
  )
}
