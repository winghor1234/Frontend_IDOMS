import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/shared/components/ui/dropdown-menu'

import type { ActivityFacets } from '../model/types'
import { MultiSlot, Slot } from './filter/filter-slots'

export type ActivityFilterSentenceProps = {
  facets: ActivityFacets
  actions: string[]
  entityTypes: string[]
  actorIds: string[]
  branchId: string | undefined
  range: string
  onActionsChange: (next: string[]) => void
  onEntityTypesChange: (next: string[]) => void
  onActorsChange: (next: string[]) => void
  onBranchChange: (next: string | undefined) => void
  onRangeChange: (next: string) => void
  actionLabelOf: (value: string) => string
  entityLabelOf: (value: string) => string
}

/**
 * "Show <all changes> by <anyone> in <all branches> over <the last 7 days>".
 *
 * A sentence rather than a filter bar because this page is opened rarely and by
 * non-technical people: the sentence states what is currently on screen *and* how to
 * change it in the same line, so there is nothing to learn before using it.
 */
export function ActivityFilterSentence({
  facets,
  actions,
  entityTypes,
  actorIds,
  branchId,
  range,
  onActionsChange,
  onEntityTypesChange,
  onActorsChange,
  onBranchChange,
  onRangeChange,
  actionLabelOf,
  entityLabelOf,
}: ActivityFilterSentenceProps) {
  const { t } = useTranslation()

  const actionLabel =
    actions.length === 0
      ? t('modules.activity.filter.allChanges')
      : actions.length === 1
        ? actionLabelOf(actions[0]!)
        : t('modules.activity.filter.nActions', { count: actions.length })

  const actorLabel =
    actorIds.length === 0
      ? t('modules.activity.filter.anyone')
      : actorIds.length === 1
        ? (facets.actors.find((a) => a.value === actorIds[0])?.label ??
          t('modules.activity.filter.onePerson'))
        : t('modules.activity.filter.nPeople', { count: actorIds.length })

  const branchLabel = branchId
    ? (facets.branches.find((b) => b.value === branchId)?.label ??
      t('modules.activity.filter.oneBranch'))
    : t('modules.activity.filter.allBranches')

  const entityLabel =
    entityTypes.length === 0
      ? null
      : entityTypes.length === 1
        ? entityLabelOf(entityTypes[0]!)
        : t('modules.activity.filter.nRecordTypes', {
            count: entityTypes.length,
          })

  const RANGES = ['1', '7', '30', '90', 'all'] as const

  return (
    <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-sm">
      <span>{t('modules.activity.filter.show')}</span>

      <MultiSlot
        label={actionLabel}
        allLabel={t('modules.activity.filter.allChanges')}
        choices={facets.actions.map((f) => ({
          value: f.value,
          label: actionLabelOf(f.value),
          count: f.count,
        }))}
        selected={actions}
        onChange={onActionsChange}
      />

      <span>{t('modules.activity.filter.by')}</span>

      <MultiSlot
        label={actorLabel}
        allLabel={t('modules.activity.filter.anyone')}
        choices={facets.actors.map((f) => ({
          value: f.value,
          label: f.label ?? f.value,
          count: f.count,
        }))}
        selected={actorIds}
        onChange={onActorsChange}
      />

      <span>{t('modules.activity.filter.in')}</span>

      <Slot active={Boolean(branchId)} label={branchLabel}>
        <DropdownMenuItem onSelect={() => onBranchChange(undefined)}>
          <Check
            className={cn('size-4', branchId && 'opacity-0')}
            aria-hidden
          />
          {t('modules.activity.filter.allBranches')}
        </DropdownMenuItem>
        {facets.branches.length > 0 && <DropdownMenuSeparator />}
        {facets.branches.map((b) => (
          <DropdownMenuItem
            key={b.value}
            onSelect={() => onBranchChange(b.value)}
          >
            <Check
              className={cn('size-4', branchId !== b.value && 'opacity-0')}
              aria-hidden
            />
            <span className="flex-1 truncate">{b.label ?? b.value}</span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {b.count}
            </span>
          </DropdownMenuItem>
        ))}
      </Slot>

      <span>{t('modules.activity.filter.over')}</span>

      <Slot active={range !== '7'} label={t(`modules.activity.range.${range}`)}>
        {RANGES.map((value) => (
          <DropdownMenuItem key={value} onSelect={() => onRangeChange(value)}>
            <Check
              className={cn('size-4', range !== value && 'opacity-0')}
              aria-hidden
            />
            {t(`modules.activity.range.${value}`)}
          </DropdownMenuItem>
        ))}
      </Slot>

      {/* Record type is a fourth clause only when it's in use — an empty slot in every
          sentence would make the line longer without telling anyone anything. */}
      {entityTypes.length > 0 ? (
        <>
          <span>{t('modules.activity.filter.about')}</span>
          <MultiSlot
            label={entityLabel!}
            allLabel={t('modules.activity.filter.allRecords')}
            choices={facets.entity_types.map((f) => ({
              value: f.value,
              label: entityLabelOf(f.value),
              count: f.count,
            }))}
            selected={entityTypes}
            onChange={onEntityTypesChange}
          />
        </>
      ) : (
        <MultiSlot
          label={t('modules.activity.filter.anyRecord')}
          allLabel={t('modules.activity.filter.allRecords')}
          choices={facets.entity_types.map((f) => ({
            value: f.value,
            label: entityLabelOf(f.value),
            count: f.count,
          }))}
          selected={entityTypes}
          onChange={onEntityTypesChange}
        />
      )}
    </div>
  )
}
