import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'

import type { ActivityFacets } from '../model/types'
import { ACTIVITY_SEVERITIES } from '../model/types'
import { MultiSlot } from './filter/filter-slots'

/**
 * The two filters that answer worry rather than curiosity: "show me only what's worth a
 * look" and "show me what NAFRI support did inside my org".
 *
 * Separate from the filter sentence because they are not part of the sentence — bolting
 * two more clauses onto "Show <x> by <y> in <z> over <w>" makes a line nobody reads. The
 * staff toggle in particular is free at the database level: `@@index([is_staff_action,
 * created_at])` has existed since the schema was written and nothing used it.
 */
export function ActivitySeverityFilter({
  facets,
  severities,
  staffOnly,
  onSeveritiesChange,
  onStaffOnlyChange,
}: {
  facets: ActivityFacets
  severities: string[]
  staffOnly: boolean
  onSeveritiesChange: (next: string[]) => void
  onStaffOnlyChange: (next: boolean) => void
}) {
  const { t } = useTranslation()
  const countOf = (value: string) =>
    facets.severities.find((f) => f.value === value)?.count

  const label =
    severities.length === 0
      ? t('modules.activity.filter.anySeverity')
      : severities.length === 1
        ? t(`modules.activity.severityName.${severities[0]}`)
        : t('modules.activity.filter.nSeverities', {
            count: severities.length,
          })

  return (
    <>
      <MultiSlot
        label={label}
        allLabel={t('modules.activity.filter.anySeverity')}
        // Driven by the fixed enum, not by the facets: a severity with zero rows under
        // the current filters still has to be selectable, otherwise the only way to find
        // the critical events is to already be looking at one.
        choices={ACTIVITY_SEVERITIES.map((value) => ({
          value,
          label: t(`modules.activity.severityName.${value}`),
          count: countOf(value) ?? 0,
        }))}
        selected={severities}
        onChange={onSeveritiesChange}
      />
      <Button
        variant={staffOnly ? 'default' : 'outline'}
        size="sm"
        className="h-8 gap-1.5 rounded-lg px-2.5 text-sm"
        onClick={() => onStaffOnlyChange(!staffOnly)}
        aria-pressed={staffOnly}
      >
        <ShieldAlert className="size-3.5" aria-hidden />
        {t('modules.activity.filter.staffOnly')}
      </Button>
    </>
  )
}
