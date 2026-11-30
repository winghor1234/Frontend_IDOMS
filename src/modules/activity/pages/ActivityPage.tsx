import { useTranslation } from 'react-i18next'
import { useIsDesktop } from '@/core/hooks/use-media-query'
import { useCanCheck } from '@/core/permissions/permission-hooks'
import { PageHeader } from '@/shared/components/layout/page-header'
import { ListErrorCard } from '@/shared/components/states/list-error-card'
import { NoAccessState } from '@/shared/components/states/no-access-state'
import { Card } from '@/shared/components/ui/card'

import { useActivityDetail } from '../api/queries'
import { ActivityDetailSheet } from '../components/ActivityDetailSheet'
import {
  ActivityFirstRun,
  ActivityNoResults,
} from '../components/ActivityEmptyStates'
import { ActivityFilterSentence } from '../components/ActivityFilterSentence'
import { ActivityList } from '../components/ActivityList'
import { ActivitySessionBanner } from '../components/ActivitySessionBanner'
import { ActivitySeverityFilter } from '../components/ActivitySeverityFilter'
import { ActivityStatTiles } from '../components/ActivityStatTiles'
import { ActivityToolbar } from '../components/ActivityToolbar'
import {
  ActivityDetailEmpty,
  ActivityDetailPane,
  ActivityDetailPaneSkeleton,
} from '../components/detail/ActivityDetailPane'
import { actionLabel, entityLabel } from '../model/presenters'
import type { ActivityAction } from '../model/types'
import { useActivity } from './useActivity'

const EMPTY_FACETS = {
  actions: [],
  severities: [],
  entity_types: [],
  actors: [],
  branches: [],
}

export function ActivityPage() {
  const { t } = useTranslation()
  const can = useCanCheck()
  const a = useActivity()
  const detail = useActivityDetail(a.selectedId)
  const isDesktop = useIsDesktop()

  if (!can('system.activity.read')) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={t('modules.activity.title')}
          description={t('modules.activity.description')}
        />
        <NoAccessState />
      </div>
    )
  }

  /** Day-one and no-results are different problems and get different answers. */
  const showFirstRun =
    !a.isLoading && a.items.length === 0 && !a.hasActiveFilters
  const showNoResults =
    !a.isLoading && a.items.length === 0 && a.hasActiveFilters

  /** Rendered into the split pane on desktop and into a sheet on smaller screens. */
  const detailBody = detail.isLoading ? (
    <ActivityDetailPaneSkeleton />
  ) : detail.data ? (
    <ActivityDetailPane
      detail={detail.data}
      isYou={
        Boolean(a.currentUserId) && detail.data.actor.id === a.currentUserId
      }
      onSelect={a.select}
    />
  ) : (
    <ActivityDetailEmpty />
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('modules.activity.eyebrow')}
        title={t('modules.activity.title')}
        description={t('modules.activity.description')}
      />

      <Card className="overflow-hidden p-0">
        <div className="space-y-4 px-5 pt-5 pb-4">
          {a.sessionId && (
            <ActivitySessionBanner
              firstItem={a.items[0]}
              total={a.total}
              onClear={a.clearSession}
            />
          )}
          <ActivityFilterSentence
            facets={a.facets ?? EMPTY_FACETS}
            actions={a.actions}
            entityTypes={a.entityTypes}
            actorIds={a.actorIds}
            branchId={a.branchId}
            range={a.range}
            onActionsChange={a.setActions}
            onEntityTypesChange={a.setEntityTypes}
            onActorsChange={a.setActors}
            onBranchChange={a.setBranch}
            onRangeChange={a.setRange}
            actionLabelOf={(v) => actionLabel(t, v as ActivityAction)}
            entityLabelOf={(v) => entityLabel(t, v)}
          />

          <div className="flex flex-wrap items-center gap-2">
            <ActivitySeverityFilter
              facets={a.facets ?? EMPTY_FACETS}
              severities={a.severities}
              staffOnly={a.staffOnly}
              onSeveritiesChange={a.setSeverities}
              onStaffOnlyChange={a.setStaffOnly}
            />
          </div>

          <ActivityToolbar
            searchDraft={a.searchDraft}
            mine={a.mine}
            hasActiveFilters={a.hasActiveFilters}
            onSearchDraftChange={a.setSearchDraft}
            onSubmitSearch={a.submitSearch}
            onMineChange={a.setMine}
            onClearFilters={a.clearFilters}
          />
          <ActivityStatTiles stats={a.stats} isLoading={a.statsLoading} />
        </div>

        {a.isError ? (
          <div className="p-5">
            <ListErrorCard
              title={t('modules.activity.loadError')}
              onRetry={() => a.refetch()}
            />
          </div>
        ) : showFirstRun ? (
          <ActivityFirstRun />
        ) : showNoResults ? (
          <ActivityNoResults
            onWiden={a.widenSearch}
            onStartOver={a.clearFilters}
          />
        ) : (
          <div className="grid border-border/60 border-t lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <ActivityList
              items={a.items}
              total={a.total}
              selectedId={a.selectedId}
              currentUserId={a.currentUserId}
              isLoading={a.isLoading}
              isFetchingMore={a.isFetchingMore}
              hasMore={a.hasMore}
              onSelect={a.select}
              onLoadMore={() => a.fetchMore()}
            />

            <div className="hidden lg:block">
              {!a.selectedId ? <ActivityDetailEmpty /> : detailBody}
            </div>
          </div>
        )}
      </Card>

      {!isDesktop && (
        <ActivityDetailSheet
          open={Boolean(a.selectedId)}
          onClose={a.clearSelection}
        >
          {detailBody}
        </ActivityDetailSheet>
      )}
    </div>
  )
}
