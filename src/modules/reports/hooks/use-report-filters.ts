import { useTranslation } from 'react-i18next'

import { useGeoOptions } from '@/modules/geo/api/queries'
import type { ReportFilters } from '../model/types'

export const currentYear = (): number => new Date().getFullYear()

/** Province / district names for the chips and the filter line, and the filters in words. */
export function useFilterWords(f: ReportFilters) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const provinces = useGeoOptions('PROVINCE')
  const districts = useGeoOptions('DISTRICT', f.province_id)
  const nameOf = (
    items: { id: string; name_lo: string }[] | undefined,
    id?: string
  ) => (id ? (items?.find((o) => o.id === id)?.name_lo ?? '…') : undefined)
  const province = nameOf(provinces.data, f.province_id)
  const district = nameOf(districts.data, f.district_id)
  const sector = f.sector ? t(`modules.projects.sector.${f.sector}`) : undefined
  const compliance = f.compliance ? k(`compliance.${f.compliance}`) : undefined
  const line =
    [province, district, sector, compliance, f.q].filter(Boolean).join(' · ') ||
    k('filter.everyone')
  const year = f.year ?? currentYear()
  const period = f.quarter ? `Q${f.quarter}` : k('filter.wholeYear')
  return {
    provinces: provinces.data ?? [],
    districts: districts.data ?? [],
    province,
    district,
    sector,
    compliance,
    line,
    period,
    year,
    /** What an export remembers ("ຈຳປາສັກ · Q3/2026"). */
    label: `${line} · ${period}/${year}`,
  }
}
