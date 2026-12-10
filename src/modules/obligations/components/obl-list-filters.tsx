import { useTranslation } from 'react-i18next'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { SimpleSelect } from '@/modules/common/components/field'
import {
  type FilterChip,
  FilterChips,
} from '@/modules/common/components/filter-chips'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { dmy, kip } from '@/modules/common/model/constants'
import { useGeoOptions } from '@/modules/geo/api/queries'
import { SECTORS } from '@/modules/projects/model/types'
import { Input } from '@/shared/components/ui/input'
import { useObligationTypesQuery } from '../api/queries'
import {
  CHIP_KEYS,
  type ChipKey,
  NO_FILTERS,
  type OblListSearch,
} from '../model/list.rules'
import {
  OBLIGATION_STATUSES,
  type ObligationSummary,
  STAGES,
  type Stage,
} from '../model/types'

const ALL = 'all'

/** ທັງໝົດ + the six pipeline stages, each with its count. */
export function OblStageTabs({
  summary,
  value,
  onChange,
}: {
  summary: ObligationSummary | undefined
  value: Stage | undefined
  onChange: (stage: Stage | undefined) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations',
  })
  const byStage = summary?.by_stage
  return (
    <CountTabs<Stage | typeof ALL>
      label={k('list.tabsLabel')}
      tabs={[
        {
          value: ALL,
          label: k('all'),
          count: byStage?.reduce((a, b) => a + b, 0),
        },
        ...STAGES.map((s) => ({
          value: s,
          label: k(`stage.${s}`),
          count: byStage?.[s],
        })),
      ]}
      value={value ?? ALL}
      onChange={(v) => onChange(v === ALL ? undefined : v)}
    />
  )
}

/** Search, province, sector, type, status, due range — and the chips of what is filtered. */
export function OblFilters({
  search,
  summary,
  onChange,
}: {
  search: OblListSearch
  summary: ObligationSummary | undefined
  onChange: (patch: Partial<OblListSearch>) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.list',
  })
  const label = useChipValue()
  const chips: FilterChip[] = CHIP_KEYS.filter(
    (key) => search[key] !== undefined
  ).map((key) => ({
    label: k(`chip.${key}`, { v: label(key, search) }),
    onRemove: () => onChange({ [key]: undefined }),
  }))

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
        <FilterSelects search={search} onChange={onChange} />
        <span className="flex items-center gap-1 text-sm">
          <Input
            type="date"
            aria-label={k('dueFrom')}
            className="w-36"
            value={search.from ?? ''}
            onChange={(e) => onChange({ from: e.target.value || undefined })}
          />
          –
          <Input
            type="date"
            aria-label={k('dueTo')}
            className="w-36"
            value={search.to ?? ''}
            onChange={(e) => onChange({ to: e.target.value || undefined })}
          />
        </span>
        <span className="ml-auto text-muted-foreground text-sm">
          {t('modules.common.list.found', { count: summary?.count ?? 0 })} ·{' '}
          <b className="text-foreground tabular-nums">
            {kip(summary?.amount ?? 0)}
          </b>
        </span>
      </div>
      <FilterChips chips={chips} onClearAll={() => onChange(NO_FILTERS)} />
    </div>
  )
}

function FilterSelects({
  search,
  onChange,
}: {
  search: OblListSearch
  onChange: (patch: Partial<OblListSearch>) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.list',
  })
  const provinces = useGeoOptions('PROVINCE').data ?? []
  const types = useObligationTypesQuery().data?.items ?? []
  const pick = (v: string) => (v === ALL ? undefined : v)
  return (
    <>
      <div className="w-40">
        <SimpleSelect
          value={search.province ?? ALL}
          onChange={(v) => onChange({ province: pick(v) })}
          options={[
            { value: ALL, label: k('allProvinces') },
            ...provinces.map((p) => ({ value: p.name_lo, label: p.name_lo })),
          ]}
        />
      </div>
      <div className="w-36">
        <SimpleSelect
          value={search.sector ?? ALL}
          onChange={(v) => onChange({ sector: SECTORS.find((s) => s === v) })}
          options={[
            { value: ALL, label: k('allSectors') },
            ...SECTORS.map((s) => ({
              value: s,
              label: t(`modules.projects.sector.${s}`),
            })),
          ]}
        />
      </div>
      <div className="w-44">
        <SimpleSelect
          value={search.type ?? ALL}
          onChange={(v) => onChange({ type: pick(v) })}
          options={[
            { value: ALL, label: k('allTypes') },
            ...types.map((x) => ({ value: x.id, label: x.name })),
          ]}
        />
      </div>
      <div className="w-40">
        <SimpleSelect
          value={search.status ?? ALL}
          onChange={(v) =>
            onChange({ status: OBLIGATION_STATUSES.find((s) => s === v) })
          }
          options={[
            { value: ALL, label: k('allStatuses') },
            ...OBLIGATION_STATUSES.map((s) => ({
              value: s,
              label: t(`modules.obligations.status.${s}`),
            })),
          ]}
        />
      </div>
    </>
  )
}

/** The readable value of one chip (names for ids / codes, d/m/y for dates). */
function useChipValue() {
  const { t } = useTranslation()
  const types = useObligationTypesQuery().data?.items ?? []
  return (key: ChipKey, s: OblListSearch): string => {
    switch (key) {
      case 'sector':
        return t(`modules.projects.sector.${s.sector}`)
      case 'type':
        return types.find((x) => x.id === s.type)?.name ?? (s.type as string)
      case 'status':
        return t(`modules.obligations.status.${s.status}`)
      case 'from':
      case 'to':
        return dmy(s[key] ?? null)
      default:
        return s[key] ?? ''
    }
  }
}
