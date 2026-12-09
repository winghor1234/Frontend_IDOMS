import { daysBetween } from './detail.rules'
import type { ObligationListItem } from './types'

/** The four KPI tiles of "ຕິດຕາມ ແລະທວງ" double as filters. */
export const TRACK_FILTERS = ['all', 'late', 'soon', 'escalated'] as const
export type TrackFilter = (typeof TRACK_FILTERS)[number]

/** "Due soon" = within this many days (the redesign's tile). */
export const SOON_DAYS = 30

type Row = Pick<ObligationListItem, 'status' | 'due_date' | 'balance'>

export function matchesTrack(f: TrackFilter, o: Row, today: string): boolean {
  const d = daysBetween(today, o.due_date)
  switch (f) {
    case 'late':
      return d < 0
    case 'soon':
      return d >= 0 && d <= SOON_DAYS
    case 'escalated':
      return o.status === 'ESCALATED'
    default:
      return true
  }
}

/** Count and owed balance per tile. */
export function trackTotals(
  rows: readonly Row[],
  today: string
): Record<TrackFilter, { count: number; amount: number }> {
  const out = Object.fromEntries(
    TRACK_FILTERS.map((f) => [f, { count: 0, amount: 0 }])
  ) as Record<TrackFilter, { count: number; amount: number }>
  for (const o of rows)
    for (const f of TRACK_FILTERS)
      if (matchesTrack(f, o, today)) {
        out[f].count++
        out[f].amount += Number(o.balance)
      }
  return out
}
