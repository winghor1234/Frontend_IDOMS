import {
  oneOf,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
export type GeoLevel = 'PROVINCE' | 'DISTRICT' | 'VILLAGE'
export const GEO_LEVELS: readonly GeoLevel[] = [
  'PROVINCE',
  'DISTRICT',
  'VILLAGE',
]

export interface GeoUsage {
  projects: number
  companies: number
  branches: number
  children: number
}

export interface GeoArea {
  id: string
  level: GeoLevel
  code: string
  name_lo: string
  name_en: string | null
  is_active: boolean
  parent_id: string | null
  parent_name: string | null
  full_name: string
  usage: GeoUsage
  in_use: boolean
  updated_at: string
}

export interface GeoTrailItem {
  id: string
  level: GeoLevel
  name_lo: string
}

export interface GeoAreaDetail extends GeoArea {
  updated_by_name: string | null
  trail: GeoTrailItem[]
  children: GeoArea[]
}

export interface GeoSummary {
  levels: Record<GeoLevel, { total: number; active: number }>
  inactive: number
}

export interface GeoOption {
  id: string
  parent_id: string | null
  code: string
  name_lo: string
  name_en: string | null
}

export interface GeoCheckParams {
  level: GeoLevel
  parent_id?: string
  code?: string
  name_lo?: string
  exclude_id?: string
}

export interface GeoCheck {
  code_taken: boolean
  name_taken: boolean
}

export type GeoStatusFilter = 'active' | 'inactive'
export type GeoUseFilter = 'used' | 'unused'

export interface GeoListParams {
  level: GeoLevel
  q?: string
  status?: GeoStatusFilter
  use?: GeoUseFilter
  limit?: number
  offset?: number
}

export interface GeoAreaPayload {
  level?: GeoLevel
  parent_id?: string | null
  /** Left out on create: the server gives the next code under the parent. */
  code?: string
  name_lo: string
  name_en: string
  is_active: boolean
}

/** `/geo` search params: the list filters live in the URL so "back" keeps them. */
export interface GeoListSearch {
  level?: GeoLevel
  q?: string
  status?: GeoStatusFilter
  use?: GeoUseFilter
  page?: number
}

/** `/geo/new` search params: the level and parent to start with (e.g. "add district" on a province). */
export interface GeoNewSearch {
  level?: GeoLevel
  parent?: string
}

export function parseGeoListSearch(
  raw: Record<string, unknown>
): GeoListSearch {
  return {
    level: oneOf(GEO_LEVELS, raw.level),
    q: searchText(raw.q),
    status: oneOf(['active', 'inactive'] as const, raw.status),
    use: oneOf(['used', 'unused'] as const, raw.use),
    page: searchPage(raw.page),
  }
}

export function parseGeoNewSearch(raw: Record<string, unknown>): GeoNewSearch {
  return {
    level: oneOf(GEO_LEVELS, raw.level),
    parent: searchId(raw.parent),
  }
}
