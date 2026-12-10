import { searchId } from '@/modules/common/model/search-params'
import type { Frequency, ObligationType } from './types'

/** Months in one cycle — same as backend `CYCLE_MONTHS`. */
export const CYCLE_MONTHS: Record<Frequency, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12,
  ONE_TIME: 1,
}

const iso = (y: number, m: number, d: number) =>
  new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)

/**
 * The calendar month / quarter / year that `today` (`YYYY-MM-DD`) falls in, and its due date —
 * `dueDay` of the month after it, clamped to that month. Mirrors backend `currentCycle`: the
 * server sets the period of a new obligation, this only previews it.
 */
export function currentCycle(
  today: string,
  frequency: Frequency,
  dueDay: number
) {
  const [y, m] = today.split('-').map(Number)
  const months = CYCLE_MONTHS[frequency]
  const first = Math.floor((m - 1) / months) * months
  const after = first + months
  const lastOfDueMonth = new Date(Date.UTC(y, after + 1, 0)).getUTCDate()
  return {
    start: iso(y, first, 1),
    end: iso(y, after, 0),
    due: iso(y, after, Math.min(Math.max(dueDay, 1), lastOfDueMonth)),
  }
}

/** The type matching the business's payment frequency (section 5), else the first one. */
export function defaultType(
  types: readonly ObligationType[],
  frequency: Frequency | undefined
): ObligationType | undefined {
  return types.find((t) => t.frequency === frequency) ?? types[0]
}

/** Section 5 keeps the amount per month; one cycle owes it once per month it spans. */
export const cycleAmount = (perMonth: string | number, frequency: Frequency) =>
  Number(perMonth) * CYCLE_MONTHS[frequency]

export interface OblFormValues {
  project_id: string
  obligation_type_id: string
  /** Whole kip as typed (digits only). */
  amount: string
  due_date: string
  note: string
}

export type FormProblem = 'project' | 'type' | 'amount' | 'due' | 'evidence'

/** What still stops "ສົ່ງກວດກາ" (design `Obl` form savebar), in form order. */
export function formProblems(
  v: OblFormValues,
  evidenceCount: number,
  today: string
): FormProblem[] {
  const problems: FormProblem[] = []
  if (!v.project_id) problems.push('project')
  if (!v.obligation_type_id) problems.push('type')
  if (!(Number(v.amount) > 0)) problems.push('amount')
  if (!v.due_date || v.due_date <= today) problems.push('due')
  if (evidenceCount < 1) problems.push('evidence')
  return problems
}

/** A draft only needs its business (the rest gets defaults). */
export const canSaveDraft = (v: OblFormValues) => Boolean(v.project_id)

/** `/obligations/new?project=` — the business to start with (from its row / detail page). */
export function parseOblNewSearch(raw: Record<string, unknown>): {
  project?: string
} {
  return { project: searchId(raw.project) }
}
