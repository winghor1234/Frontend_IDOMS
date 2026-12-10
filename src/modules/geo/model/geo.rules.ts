import type { GeoLevel, GeoUsage } from './types'

export const PARENT_LEVEL: Record<GeoLevel, GeoLevel | null> = {
  PROVINCE: null,
  DISTRICT: 'PROVINCE',
  VILLAGE: 'DISTRICT',
}

export const CHILD_LEVEL: Record<GeoLevel, GeoLevel | null> = {
  PROVINCE: 'DISTRICT',
  DISTRICT: 'VILLAGE',
  VILLAGE: null,
}

/** Placeholder code per level, in the seeded pattern (P01, D0101, V010101). */
export const CODE_HINT: Record<GeoLevel, string> = {
  PROVINCE: 'P18',
  DISTRICT: 'D1603',
  VILLAGE: 'V160102',
}

/** How an area reads in pickers: "ຈຳປາສັກ - Champasak". */
export const displayName = (nameLo: string, nameEn: string | null) =>
  nameEn ? `${nameLo} - ${nameEn}` : nameLo

/** Full address of a new area: its own name, then its parent's full name. */
export const previewFull = (nameLo: string, parentFull?: string | null) =>
  [nameLo, parentFull].filter(Boolean).join(', ')

export interface GeoFormValues {
  level: GeoLevel
  parent_id: string
  name_lo: string
  name_en: string
  code: string
}

export type GeoFormField = 'parent_id' | 'name_lo' | 'name_en' | 'code'

/** Required fields still empty, in form order. */
export function missingFields(f: GeoFormValues): GeoFormField[] {
  const out: GeoFormField[] = []
  if (PARENT_LEVEL[f.level] && !f.parent_id) out.push('parent_id')
  if (!f.name_lo.trim()) out.push('name_lo')
  if (!f.name_en.trim()) out.push('name_en')
  if (!f.code.trim()) out.push('code')
  return out
}

/** Non-zero usage parts, for "ຖືກອ້າງອີງໂດຍ 2 ທຸລະກິດ, 5 ພື້ນທີ່ຍ່ອຍ". */
export const usageParts = (u: GeoUsage) =>
  (['projects', 'companies', 'branches', 'children'] as const)
    .filter((k) => u[k] > 0)
    .map((k) => ({ key: k, n: u[k] }))
