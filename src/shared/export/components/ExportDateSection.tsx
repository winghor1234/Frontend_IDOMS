import { CalendarRange } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FormSectionCard, FormSelect } from '@/shared/components/form'
import { FormDateRange } from '@/shared/components/form/fields/FormDateRange'

/** See `ExportEntitySection` for why every export page shares this one copy namespace. */
const k = (suffix: string) => `exportData.${suffix}`

export interface ExportDateSectionProps {
  /** Names of the entities that carry no timestamp, already translated. */
  datelessEntities: string[]
}

/**
 * The one filter that spans the workbook. Shared by every export page in the app.
 *
 * The `Match on` picker exists because "created" and "last updated" answer different questions
 * and an export tool that silently picked one would be wrong half the time: "what did we add in
 * August" and "what has anyone touched since Friday" are both things people come here for.
 *
 * Entities with no timestamp are NAMED rather than quietly exempted. A range that appears global
 * but skips some sheets is the sort of thing nobody notices until the numbers are already in a
 * report.
 */
export function ExportDateSection({
  datelessEntities,
}: ExportDateSectionProps) {
  const { t } = useTranslation()

  return (
    <FormSectionCard
      accent="brand"
      icon={<CalendarRange aria-hidden />}
      title={t(k('dates.title'))}
      description={t(k('dates.description'))}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <FormDateRange
          name="dateRange"
          label={t(k('dates.rangeLabel'))}
          placeholder={t(k('dates.placeholder'))}
          hint={t(k('dates.openEnded'))}
          labels={{
            today: t(k('presets.today')),
            last7: t(k('presets.last7')),
            last30: t(k('presets.last30')),
            thisMonth: t(k('presets.thisMonth')),
            lastMonth: t(k('presets.lastMonth')),
            last90: t(k('presets.last90')),
            clear: t(k('presets.clear')),
          }}
        />
        <FormSelect
          name="dateTarget"
          label={t(k('dates.targetLabel'))}
          options={[
            { value: 'created_at', label: t(k('dates.targetCreated')) },
            { value: 'updated_at', label: t(k('dates.targetUpdated')) },
          ]}
        />
      </div>

      {datelessEntities.length > 0 && (
        <p className="text-muted-foreground text-sm">
          {t(k('dates.noDates'), { entities: datelessEntities.join(', ') })}
        </p>
      )}
    </FormSectionCard>
  )
}
