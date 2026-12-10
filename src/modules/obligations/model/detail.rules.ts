import { oneOf } from '@/modules/common/model/search-params'
import type {
  ObligationDetail,
  ObligationHistoryEntry,
  ObligationStatus,
} from './types'

/** Statuses per pipeline stage 0–5 — same as backend `STAGE_STATUSES`. */
export const STAGE_STATUSES: readonly (readonly ObligationStatus[])[] = [
  ['DRAFT', 'RETURNED'],
  ['REVIEW'],
  ['NOTIFIED'],
  ['COLLECTING', 'ESCALATED', 'OBJECTION'],
  ['VERIFYING'],
  ['CLOSED'],
]

/** Who must act now: the department the obligation is waiting on. */
export type Holder = 'tracking' | 'inspection' | 'finance' | 'none'

export function holderOf(
  o: Pick<ObligationDetail, 'status'> &
    Partial<Pick<ObligationDetail, 'approval' | 'certificate'>>
): Holder {
  // Every approval chain ends with inspection / the head, whatever the status says.
  if (o.approval) return 'inspection'
  switch (o.status) {
    case 'REVIEW':
    case 'OBJECTION':
      return 'inspection'
    case 'VERIFYING':
      return 'finance'
    case 'CLOSED':
      // A list row does not carry the certificate: nothing is known to be pending.
      if (o.certificate === undefined) return 'none'
      if (!o.certificate) return 'tracking' // prepares the certificate
      return o.certificate.status === 'PENDING_SIGN' ? 'inspection' : 'none'
    case 'CANCELLED':
      return 'none'
    default:
      return 'tracking'
  }
}

/** Days from `today` to `due`, both `YYYY-MM-DD`; negative when late. */
export function daysBetween(today: string, due: string): number {
  const ms = Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)
  return Math.round(ms / 86_400_000)
}

const OPEN: readonly ObligationStatus[] = [
  'NOTIFIED',
  'COLLECTING',
  'ESCALATED',
  'OBJECTION',
  'VERIFYING',
]

/** The "time" cell: days left / late while money is owed, null otherwise. */
export function dueNote(
  o: Pick<ObligationDetail, 'status' | 'due_date'>,
  today: string
): { kind: 'left' | 'today' | 'late'; days: number } | null {
  if (!OPEN.includes(o.status)) return null
  const d = daysBetween(today, o.due_date)
  if (d > 0) return { kind: 'left', days: d }
  if (d === 0) return { kind: 'today', days: 0 }
  return { kind: 'late', days: -d }
}

export interface PathStep {
  stage: number
  state: 'done' | 'now' | 'todo'
  /** The row that first moved the obligation into this stage (who / when), if any. */
  entry: ObligationHistoryEntry | null
}

/**
 * The work path (aside): each stage with its state and the history row that reached it.
 * `current` is the page's stage index (`STAGE_STATUSES.length` once closed, -1 when
 * cancelled). `history` is newest first, as the API sends it.
 */
export function workPath(
  history: readonly ObligationHistoryEntry[],
  current: number
): PathStep[] {
  const oldestFirst = [...history].reverse()
  return STAGE_STATUSES.map((statuses, stage) => ({
    stage,
    state: stage < current ? 'done' : stage === current ? 'now' : 'todo',
    entry: oldestFirst.find((h) => statuses.includes(h.to_status)) ?? null,
  }))
}

/** The note of the latest "send back" — shown as a banner while RETURNED. */
export function returnEntry(
  o: Pick<ObligationDetail, 'status' | 'history'>
): ObligationHistoryEntry | null {
  if (o.status !== 'RETURNED') return null
  return o.history.find((h) => h.to_status === 'RETURNED') ?? null
}

/** `?act=` — open the payment or objection form right away (from the list's row menu). */
export type DetailAct = 'payment' | 'objection'

export function parseOblDetailSearch(raw: Record<string, unknown>): {
  act?: DetailAct
} {
  return { act: oneOf(['payment', 'objection'] as const, raw.act) }
}

/** What stops "ສົ່ງກວດກາ" of a draft (same rule as the server): an amount, then evidence. */
export function submitGap(
  o: Pick<ObligationDetail, 'amount' | 'documents'>
): 'amountRequired' | 'evidenceRequired' | null {
  if (Number(o.amount) <= 0) return 'amountRequired'
  if (!o.documents.length) return 'evidenceRequired'
  return null
}
