import { Map as MapIcon, Table2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { SimpleSelect } from '@/modules/common/components/field'
import { FilterChips } from '@/modules/common/components/filter-chips'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { useGeoOptions } from '@/modules/geo/api/queries'
import {
  BIZ_TABS,
  type BizListSearch,
  type BizTab,
  COMPLIANCE,
  type Compliance,
  type ProjectSummary,
  SECTORS,
  type Sector,
} from '../model/types'

const ALL = 'all'

/** ທັງໝົດ / ໃຊ້ງານ / ໃບອະນຸຍາດໃກ້ໝົດ / ປິດໃຊ້ງານ / ຮ່າງ — each with its count. */
export function BizTabs({
  counts,
  value,
  onChange,
}: {
  counts: ProjectSummary | undefined
  value: BizTab
  onChange: (tab: BizTab) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.tabs',
  })
  return (
    <CountTabs
      label={k('label')}
      tabs={BIZ_TABS.map((tab) => ({
        value: tab,
        label: k(tab),
        count: counts?.[tab],
      }))}
      value={value}
      onChange={onChange}
    />
  )
}

/** Search, province, sector, table / map — and the chips of what is filtered. */
export function BizFilters({
  search,
  found,
  onChange,
}: {
  search: BizListSearch
  found: number
  onChange: (patch: Partial<BizListSearch>) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.list',
  })
  const provinces = useGeoOptions('PROVINCE').data ?? []
  const sectorName = (s: Sector) => t(`modules.projects.sector.${s}`)
  const complianceName = (c: Compliance) =>
    t(`modules.projects.compliance.${c.toLowerCase()}`)
  const chips = [
    search.q && {
      label: k('chip.q', { v: search.q }),
      onRemove: () => onChange({ q: undefined }),
    },
    search.province && {
      label: k('chip.province', { v: search.province }),
      onRemove: () => onChange({ province: undefined }),
    },
    search.sector && {
      label: k('chip.sector', { v: sectorName(search.sector) }),
      onRemove: () => onChange({ sector: undefined }),
    },
    search.compliance && {
      label: k('chip.compliance', { v: complianceName(search.compliance) }),
      onRemove: () => onChange({ compliance: undefined }),
    },
  ].filter((c) => !!c)

  return (
    <div className="border-b">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <div className="min-w-48 flex-1">
          <SearchInput
            value={search.q ?? ''}
            onChange={(v) => onChange({ q: v || undefined })}
            placeholder={k('search')}
          />
        </div>
        <div className="w-48">
          <SimpleSelect
            value={search.province ?? ALL}
            onChange={(v) => onChange({ province: v === ALL ? undefined : v })}
            options={[
              { value: ALL, label: k('allProvinces') },
              ...provinces.map((p) => ({ value: p.name_lo, label: p.name_lo })),
            ]}
          />
        </div>
        <div className="w-40">
          <SimpleSelect<Sector | typeof ALL>
            value={search.sector ?? ALL}
            onChange={(v) => onChange({ sector: v === ALL ? undefined : v })}
            options={[
              { value: ALL, label: k('allSectors') },
              ...SECTORS.map((s) => ({ value: s, label: sectorName(s) })),
            ]}
          />
        </div>
        <div className="w-44">
          <SimpleSelect<Compliance | typeof ALL>
            value={search.compliance ?? ALL}
            onChange={(v) =>
              onChange({ compliance: v === ALL ? undefined : v })
            }
            options={[
              { value: ALL, label: k('allCompliance') },
              ...COMPLIANCE.map((c) => ({
                value: c,
                label: complianceName(c),
              })),
            ]}
          />
        </div>
        <fieldset
          aria-label={k('viewLabel')}
          className="m-0 flex rounded-md border border-input p-0.5"
        >
          {(['table', 'map'] as const).map((v) => {
            const Icon = v === 'map' ? MapIcon : Table2
            const on = (search.view ?? 'table') === v
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({ view: v === 'map' ? 'map' : undefined })
                }
                className="flex items-center gap-1.5 rounded px-2.5 py-1 text-muted-foreground text-sm aria-pressed:bg-foreground aria-pressed:text-background"
              >
                <Icon aria-hidden className="size-4" />
                {k(`viewName.${v}`)}
              </button>
            )
          })}
        </fieldset>
        <span className="ml-auto text-muted-foreground text-sm">
          {t('modules.common.list.found', { count: found })}
        </span>
      </div>
      <FilterChips
        chips={chips}
        onClearAll={() =>
          onChange({ q: undefined, province: undefined, sector: undefined })
        }
      />
    </div>
  )
}
