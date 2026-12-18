import { CalendarDays } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { SimpleSelect } from '@/modules/common/components/field'
import {
  type FilterChip,
  FilterChips,
} from '@/modules/common/components/filter-chips'
import { FilterSelect } from '@/modules/common/components/filter-select'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { SECTORS } from '@/modules/projects/model/types'
import type { useFilterWords } from '../hooks/use-report-filters'
import { COMPLIANCE, QUARTERS, type ReportFilters } from '../model/types'

const ALL = '_all'
/** This year and the four before it. */
const yearsUpTo = (y: number) => Array.from({ length: 5 }, (_, i) => y - i)

/** The card under the tabs: search, year, quarter, place, type, compliance; chips; the period line. */
export function ReportFiltersCard({
  filters,
  words,
  context,
  onChange,
}: {
  filters: ReportFilters
  words: ReturnType<typeof useFilterWords>
  context: string
  onChange: (patch: Partial<ReportFilters>) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const thisYear = new Date().getFullYear()
  const chips: FilterChip[] = [
    words.year !== thisYear && {
      label: k('filter.chipYear', { value: words.year }),
      onRemove: () => onChange({ year: undefined }),
    },
    filters.quarter && {
      label: k('filter.chipQuarter', { value: filters.quarter }),
      onRemove: () => onChange({ quarter: undefined }),
    },
    words.province && {
      label: k('filter.chipProvince', { value: words.province }),
      onRemove: () =>
        onChange({ province_id: undefined, district_id: undefined }),
    },
    words.district && {
      label: k('filter.chipDistrict', { value: words.district }),
      onRemove: () => onChange({ district_id: undefined }),
    },
    words.sector && {
      label: k('filter.chipSector', { value: words.sector }),
      onRemove: () => onChange({ sector: undefined }),
    },
    words.compliance && {
      label: words.compliance,
      onRemove: () => onChange({ compliance: undefined }),
    },
    filters.q && {
      label: k('filter.chipSearch', { value: filters.q }),
      onRemove: () => onChange({ q: undefined }),
    },
  ].filter((c): c is FilterChip => !!c)
  const clearAll = () =>
    onChange({
      year: undefined,
      quarter: undefined,
      province_id: undefined,
      district_id: undefined,
      sector: undefined,
      compliance: undefined,
      q: undefined,
    })

  return (
    <section className="rounded-lg border bg-card">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <div className="min-w-56 flex-1">
          <SearchInput
            value={filters.q ?? ''}
            onChange={(v) => onChange({ q: v || undefined })}
            placeholder={k('filter.search')}
          />
        </div>
        <div className="w-32">
          <SimpleSelect
            value={String(words.year)}
            onChange={(v) =>
              onChange({ year: Number(v) === thisYear ? undefined : Number(v) })
            }
            options={yearsUpTo(thisYear).map((y) => ({
              value: String(y),
              label: k('filter.year', { year: y }),
            }))}
          />
        </div>
        <div className="w-44">
          <SimpleSelect
            value={filters.quarter ? String(filters.quarter) : ALL}
            onChange={(v) =>
              onChange({ quarter: v === ALL ? undefined : Number(v) })
            }
            options={[
              { value: ALL, label: k('filter.wholeYear') },
              ...QUARTERS.map((q) => ({
                value: String(q),
                label: k(`filter.quarter.${q}`),
              })),
            ]}
          />
        </div>
        <FilterSelect
          value={filters.province_id}
          allLabel={k('filter.allProvinces')}
          options={words.provinces.map((p) => p.id)}
          label={(id) =>
            words.provinces.find((p) => p.id === id)?.name_lo ?? id
          }
          onChange={(province_id) =>
            onChange({ province_id, district_id: undefined })
          }
        />
        {filters.province_id ? (
          <FilterSelect
            value={filters.district_id}
            allLabel={k('filter.allDistricts')}
            options={words.districts.map((d) => d.id)}
            label={(id) =>
              words.districts.find((d) => d.id === id)?.name_lo ?? id
            }
            onChange={(district_id) => onChange({ district_id })}
          />
        ) : (
          <span className="w-44 rounded-md border px-3 py-2 text-muted-foreground text-sm">
            {k('filter.districtFirst')}
          </span>
        )}
        <FilterSelect
          value={filters.sector}
          allLabel={k('filter.allSectors')}
          options={SECTORS}
          label={(s) => t(`modules.projects.sector.${s}`)}
          onChange={(sector) => onChange({ sector })}
        />
        <FilterSelect
          value={filters.compliance}
          allLabel={k('filter.allCompliance')}
          options={COMPLIANCE}
          label={(c) => k(`compliance.${c}`)}
          onChange={(compliance) => onChange({ compliance })}
        />
      </div>
      <FilterChips chips={chips} onClearAll={clearAll} />
      <p
        className="m-0 flex items-center gap-2 border-t px-4 py-2 text-muted-foreground text-sm"
        aria-live="polite"
      >
        <CalendarDays aria-hidden className="size-4" />
        {context}
      </p>
    </section>
  )
}
