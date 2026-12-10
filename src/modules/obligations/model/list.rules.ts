import {
  oneOf,
  searchDate,
  searchFlag,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import { SECTORS, type Sector } from '@/modules/projects/model/types'
import {
  OBLIGATION_STATUSES,
  type ObligationFilters,
  type ObligationListItem,
  type ObligationListParams,
  type ObligationStatus,
  STAGES,
  type Stage,
} from './types'

export const OBL_PAGE_SIZE = 20

/** URL state of `/obligations` (design `Obl` list). */
export interface OblListSearch {
  stage?: Stage
  q?: string
  province?: string
  sector?: Sector
  /** Obligation type id. */
  type?: string
  status?: ObligationStatus
  /** Due date range, `YYYY-MM-DD`. */
  from?: string
  to?: string
  page?: number
  /** Latest due date first. */
  desc?: true
}

export function parseOblListSearch(
  raw: Record<string, unknown>
): OblListSearch {
  return {
    stage: oneOf(STAGES, Number(raw.stage)),
    q: searchText(raw.q),
    province: searchText(raw.province),
    sector: oneOf(SECTORS, raw.sector),
    type: searchId(raw.type),
    status: oneOf(OBLIGATION_STATUSES, raw.status),
    from: searchDate(raw.from),
    to: searchDate(raw.to),
    page: searchPage(raw.page),
    desc: searchFlag(raw.desc),
  }
}

/** The toolbar filters of the URL (without the stage tab and paging) as API params. */
export function filtersOf(s: OblListSearch): ObligationFilters {
  return {
    q: s.q?.trim() || undefined,
    province: s.province,
    sector: s.sector,
    obligation_type_id: s.type,
    status: s.status,
    due_from: s.from,
    due_to: s.to,
  }
}

export function listParams(s: OblListSearch): ObligationListParams {
  const page = s.page ?? 1
  return {
    ...filtersOf(s),
    stage: s.stage,
    sort: 'due_date',
    order: s.desc ? 'desc' : 'asc',
    limit: OBL_PAGE_SIZE,
    offset: (page - 1) * OBL_PAGE_SIZE,
  }
}

/** Toolbar filters that show as chips (the stage tab and paging are not filters). */
export const CHIP_KEYS = [
  'q',
  'province',
  'sector',
  'type',
  'status',
  'from',
  'to',
] as const satisfies readonly (keyof OblListSearch)[]

export type ChipKey = (typeof CHIP_KEYS)[number]

export const isFiltered = (s: OblListSearch) =>
  CHIP_KEYS.some((key) => s[key] !== undefined)

/** Every chip filter cleared (a patch for the URL). */
export const NO_FILTERS = Object.fromEntries(
  CHIP_KEYS.map((key) => [key, undefined])
) as Record<ChipKey, undefined>

const EDITABLE: readonly ObligationStatus[] = ['DRAFT', 'RETURNED']
const OWED: readonly ObligationStatus[] = [
  'NOTIFIED',
  'COLLECTING',
  'ESCALATED',
]

/** Which row-menu actions fit the row (permissions are checked by the caller). */
export function rowActions(o: Pick<ObligationListItem, 'status' | 'balance'>) {
  const owed = OWED.includes(o.status) && Number(o.balance) > 0
  return {
    edit: EDITABLE.includes(o.status),
    payment: owed,
    objection: owed,
  }
}

/** Ticked rows that "ສົ່ງກວດກາ" can send: drafts and returned ones. */
export const submittableIds = (
  rows: readonly Pick<ObligationListItem, 'id' | 'status'>[],
  selected: ReadonlySet<string>
) =>
  rows
    .filter((r) => selected.has(r.id) && EDITABLE.includes(r.status))
    .map((r) => r.id)
