import { EXPIRY_WARN_DAYS } from '@/modules/common/model/constants'
import type { ObligationListItem } from '@/modules/obligations/model/types'
import {
  BIZ_PAGE_SIZE,
  type BizListSearch,
  type ProjectListItem,
  type ProjectListParams,
  REQUIRED_SECTIONS,
  type SectionKey,
} from './types'

/** Obligation statuses that still wait for money (mirrors backend `OPEN`, minus drafts). */
const OPEN = new Set([
  'NOTIFIED',
  'COLLECTING',
  'ESCALATED',
  'OBJECTION',
  'VERIFYING',
])

/** The list URL → the API query: tab, filters, name sort and page. */
export function listParams(s: BizListSearch): ProjectListParams {
  const page = s.page ?? 1
  return {
    q: s.q?.trim() || undefined,
    province: s.province,
    sector: s.sector,
    compliance: s.tab === 'non' ? 'NON' : s.compliance,
    ...(s.tab === 'active' && { status: 'ACTIVE' }),
    ...(s.tab === 'suspended' && { status: 'SUSPENDED' }),
    ...(s.tab === 'pending' && { status: 'PENDING_REVIEW' }),
    ...(s.tab === 'draft' && { status: 'DRAFT,RETURNED' }),
    ...(s.tab === 'expiring' && { expiring_within_days: EXPIRY_WARN_DAYS }),
    sort: 'company_name',
    order: s.desc ? 'desc' : 'asc',
    limit: BIZ_PAGE_SIZE,
    offset: (page - 1) * BIZ_PAGE_SIZE,
  }
}

/** Days until a date (UTC days), or null without a date. */
export function daysLeft(
  iso: string | null,
  today = new Date()
): number | null {
  if (!iso) return null
  const start = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  )
  return Math.round(
    (Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - start) / 86_400_000
  )
}

/** A license is "expiring" from `EXPIRY_WARN_DAYS` before its end (expired counts too). */
export const isExpiring = (days: number | null): boolean =>
  days !== null && days <= EXPIRY_WARN_DAYS

/** Latitude out of range while the swap is valid — the two were typed the wrong way round. */
export function looksSwapped(lat: string, lng: string): boolean {
  const a = Number(lat)
  const b = Number(lng)
  if (!lat.trim() || !lng.trim() || Number.isNaN(a) || Number.isNaN(b))
    return false
  return Math.abs(a) > 90 && Math.abs(b) <= 90 && Math.abs(a) <= 180
}

/** ຄວາມຄົບຖ້ວນ: share of the required sections (1–5) that are complete, in %. */
export function completeness(sections: Record<SectionKey, boolean>): number {
  const done = REQUIRED_SECTIONS.filter((k) => sections[k]).length
  return Math.round((done / REQUIRED_SECTIONS.length) * 100)
}

/** ກຳນົດທີ່ຈະມາ: open obligations with money owed, earliest due first. */
export function upcomingDues(
  items: ObligationListItem[],
  max = 3
): ObligationListItem[] {
  return items
    .filter((o) => OPEN.has(o.status) && Number(o.balance) > 0)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, max)
}

export interface MapPoint {
  item: ProjectListItem
  lat: number
  lng: number
}

/** Rows that have a usable GPS pin. */
export function mapPoints(items: ProjectListItem[]): MapPoint[] {
  return items.flatMap((item) => {
    const lat = Number(item.latitude)
    const lng = Number(item.longitude)
    const ok =
      item.latitude !== null &&
      item.longitude !== null &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    return ok ? [{ item, lat, lng }] : []
  })
}
