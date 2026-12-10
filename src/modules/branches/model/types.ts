import {
  oneOf,
  searchFlag,
  searchText,
} from '@/modules/common/model/search-params'
export const BRANCH_TYPES = [
  'HEAD_OFFICE',
  'PROVINCIAL',
  'SERVICE_UNIT',
] as const
export type BranchType = (typeof BRANCH_TYPES)[number]

export interface BranchUsage {
  members: number
  companies: number
}

/** A branch as `/branches` returns it. */
export interface Branch {
  id: string
  code: string
  name: string
  type: BranchType
  area: string | null
  phone: string | null
  email: string | null
  address: string | null
  province_id: string | null
  district_id: string | null
  village_id: string | null
  province: string | null
  district: string | null
  village: string | null
  latitude: string | null
  longitude: string | null
  is_main: boolean
  is_active: boolean
  accepts_intake: boolean
  usage: BranchUsage
  /** Why it cannot be deleted, or null. */
  delete_block: 'main' | 'used' | null
  updated_at: string
}

export interface BranchManager {
  user_id: string
  name: string | null
  email: string | null
}

export interface BranchDetail extends Branch {
  managers: BranchManager[]
  open_obligations: number
  updated_by_name: string | null
}

export interface BranchList {
  items: Branch[]
  counts: { active: number; inactive: number; all: number }
}

export interface BranchOption {
  id: string
  code: string
  name: string
  is_main: boolean
  accepts_intake: boolean
}

export interface BranchCheck {
  taken_by: { id: string; name: string } | null
}

/** Body of POST / PATCH /branches. */
export interface BranchPayload {
  name?: string
  code?: string
  type?: BranchType
  area?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  province_id?: string | null
  district_id?: string | null
  village_id?: string | null
  village?: string | null
  latitude?: number | null
  longitude?: number | null
  is_active?: boolean
  accepts_intake?: boolean
  is_main?: true
}

export const BRANCH_TABS = ['active', 'inactive', 'all'] as const
export type BranchTab = (typeof BRANCH_TABS)[number]

/** `/branches` search params: the tab, the search box and the name sort live in the URL. */
export interface BranchListSearch {
  tab?: BranchTab
  q?: string
  /** Name sort: absent = A→Z. */
  desc?: true
}

export function parseBranchListSearch(
  raw: Record<string, unknown>
): BranchListSearch {
  const tab = oneOf(BRANCH_TABS, raw.tab)
  return {
    tab: tab === 'active' ? undefined : tab,
    q: searchText(raw.q),
    desc: searchFlag(raw.desc),
  }
}
