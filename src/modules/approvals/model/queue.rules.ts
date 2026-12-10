import type {
  ApprovalRequest,
  ApprovalStep,
  QueueSearch,
  QueueType,
  SlaBucket,
} from './types'
import { QUEUE_TYPES } from './types'

const DAY = 86_400_000

/** Calendar days from `from` to `to` (local dates, time of day ignored). */
export function daysBetween(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((b.getTime() - a.getTime()) / DAY)
}

export interface Sla {
  /** Days left until the deadline; negative = that many days late. */
  left: number
  days: number
  /** Share of the allowed time already used, 6–100 (never an empty bar). */
  pct: number
  bucket: SlaBucket
}

/** The open step's deadline as the design's SLA bar; null when the step has none. */
export function slaOf(step: ApprovalStep | undefined, today: Date): Sla | null {
  if (!step?.due_at) return null
  const left = daysBetween(today, new Date(step.due_at))
  const days = Math.max(1, step.sla_days ?? 1)
  const pct = Math.min(
    100,
    Math.max(6, Math.round(((days - left) / days) * 100))
  )
  const bucket: SlaBucket = left < 0 ? 'late' : left === 0 ? 'today' : 'ok'
  return { left, days, pct, bucket }
}

export function currentStep(r: ApprovalRequest): ApprovalStep | undefined {
  return r.steps.find((s) => s.step_no === r.current_step)
}

export const requestSla = (r: ApprovalRequest, today: Date) =>
  slaOf(currentStep(r), today)

const haystack = (r: ApprovalRequest) =>
  [r.code, r.company, r.title, r.ref, r.subject, r.id]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

/**
 * The queue as shown: tab + search + SLA filter, least time left first
 * (no deadline last, then oldest submitted first).
 */
export function filterQueue(
  items: ApprovalRequest[],
  search: QueueSearch,
  today: Date
): ApprovalRequest[] {
  const q = search.q?.trim().toLowerCase()
  const left = (r: ApprovalRequest) =>
    requestSla(r, today)?.left ?? Number.POSITIVE_INFINITY
  return items
    .filter((r) => !search.tab || r.type === search.tab)
    .filter((r) => !q || haystack(r).includes(q))
    .filter((r) => !search.sla || requestSla(r, today)?.bucket === search.sla)
    .sort(
      (a, b) =>
        left(a) - left(b) || a.submitted_at.localeCompare(b.submitted_at)
    )
}

export function tabCounts(
  items: ApprovalRequest[]
): Record<QueueType | 'all', number> {
  const counts = { all: items.length } as Record<QueueType | 'all', number>
  for (const t of QUEUE_TYPES)
    counts[t] = items.filter((r) => r.type === t).length
  return counts
}

export const lateCount = (items: ApprovalRequest[], today: Date) =>
  items.filter((r) => requestSla(r, today)?.bucket === 'late').length

/**
 * Bulk "ອະນຸມັດທີ່ເລືອກ" only takes requests the user may decide now and that need no comment
 * to approve (return / reject always need a reason, so they are one at a time).
 */
export function bulkApprovable(
  r: ApprovalRequest,
  canDecide: boolean
): boolean {
  return canDecide && !currentStep(r)?.require_comment
}

/** The step after the open one (what an approval hands over to), if any. */
export function stepAfter(r: ApprovalRequest): ApprovalStep | undefined {
  return r.steps.find((s) => s.step_no === r.current_step + 1)
}

/** Last 12 months, newest first, as `YYYY-MM` (history period filter). */
export function recentMonths(today: Date, n = 12): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}
