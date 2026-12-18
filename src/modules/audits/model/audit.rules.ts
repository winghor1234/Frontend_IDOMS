import type { Tone } from '@/modules/common/components/status-chip'
import {
  AUDIT_CATEGORIES,
  type AuditCategory,
  type AuditMark,
  type AuditTab,
  type Thresholds,
} from './types'

export const WEIGHT_MIN = 1
export const WEIGHT_MAX = 40
const DAY_MS = 86_400_000

export const TAB_TONE: Record<AuditTab, Tone> = {
  OK: 'ok',
  PARTIAL: 'warn',
  NON: 'bad',
  WAIT: 'muted',
}
export const MARK_TONE: Record<AuditMark, Tone> = {
  PASS: 'ok',
  PARTIAL: 'warn',
  FAIL: 'bad',
}
const POINTS: Record<AuditMark, number> = { PASS: 1, PARTIAL: 0.5, FAIL: 0 }

interface Markable {
  code: string
  weight: number
  is_mandatory: boolean
  result: AuditMark | null
  note: string | null
}

export const verdictOf = (score: number, t: Thresholds): AuditTab =>
  score >= t.ok_min ? 'OK' : score >= t.partial_min ? 'PARTIAL' : 'NON'

/** Points of one item: `10 / 20`, or `— / 20` while unmarked. */
export const pointsOf = (i: { weight: number; result: AuditMark | null }) =>
  i.result ? i.weight * POINTS[i.result] : null

/**
 * The live score of the assess page (mirrors the server): marked items only, weights scaled
 * to 100; the verdict stays WAIT until every item is marked, and a failed mandatory item caps
 * an OK at PARTIAL.
 */
export function liveResult(items: Markable[], t: Thresholds) {
  const marked = items.filter((i) => i.result)
  const weight = marked.reduce((s, i) => s + i.weight, 0)
  const earned = marked.reduce((s, i) => s + (pointsOf(i) ?? 0), 0)
  const score = weight ? Math.round((earned / weight) * 100) : 0
  const complete = items.length > 0 && marked.length === items.length
  const mustFail = marked
    .filter((i) => i.is_mandatory && i.result === 'FAIL')
    .map((i) => i.code)
  const raw = complete ? verdictOf(score, t) : 'WAIT'
  return {
    score,
    complete,
    mustFail,
    done: marked.length,
    tab: raw === 'OK' && mustFail.length ? ('PARTIAL' as const) : raw,
    count: (m: AuditMark) => marked.filter((i) => i.result === m).length,
  }
}

export const needsNote = (i: Markable) =>
  (i.result === 'PARTIAL' || i.result === 'FAIL') && !i.note?.trim()

/** Why the result cannot be sent yet (null = ready). */
export function assessProblem(
  items: Markable[]
): { kind: 'open'; n: number } | { kind: 'notes'; codes: string } | null {
  const open = items.filter((i) => !i.result).length
  if (open) return { kind: 'open', n: open }
  const noNote = items.filter(needsNote).map((i) => i.code)
  return noNote.length ? { kind: 'notes', codes: noNote.join(', ') } : null
}

/** Items grouped by category in the design's order; empty groups are left out. */
export function byCategory<T extends { category: AuditCategory }>(items: T[]) {
  return AUDIT_CATEGORIES.map((category) => ({
    category,
    items: items.filter((i) => i.category === category),
  })).filter((g) => g.items.length)
}

export const weightOf = (items: { weight: number }[]) =>
  items.reduce((s, i) => s + i.weight, 0)

/** "ດີຂຶ້ນ / ຫຼຸດລົງ / ຄືເກົ່າ" between two marks (null when the new one is open). */
export function markChange(
  before: AuditMark | null,
  now: AuditMark | null
): 'up' | 'down' | 'same' | null {
  if (!now) return null
  const d = POINTS[now] - (before ? POINTS[before] : 0)
  return d > 0 ? 'up' : d < 0 ? 'down' : 'same'
}

/** `+5` / `-27` / `0`, or null when either score is missing. */
export const scoreDelta = (now: number | null, before: number | null) =>
  now !== null && before !== null ? now - before : null

/** Days from today to a finding's due date (negative = late). */
export const daysLeft = (due: string, today: string) =>
  Math.round((Date.parse(due) - Date.parse(today)) / DAY_MS)

/** "ເກນຕັດສິນຜົນ" must keep partial below compliant. */
export const thresholdsValid = (t: Thresholds) =>
  t.ok_min >= 1 &&
  t.ok_min <= 100 &&
  t.partial_min >= 1 &&
  t.partial_min < t.ok_min

export interface AuditFormValues {
  project_id: string
  type: string
  visit_date: string
  lead_id: string
  categories: AuditCategory[]
}

/** What the open-audit form still lacks (keys of `form.problem.*`). */
export function auditFormProblems(
  f: AuditFormValues,
  today: string,
  editing: boolean
): string[] {
  const out: string[] = []
  if (!f.project_id) out.push('business')
  if (!f.type) out.push('type')
  if (!f.visit_date) out.push('visitDate')
  else if (!editing && f.visit_date < today) out.push('pastDate')
  if (!f.lead_id) out.push('lead')
  if (!f.categories.length) out.push('scope')
  return out
}

export interface CriterionFormValues {
  name: string
  category: string
  weight: string
  pass_if: string
}

export const weightInRange = (w: string) => {
  const n = Number(w)
  return Number.isInteger(n) && n >= WEIGHT_MIN && n <= WEIGHT_MAX
}

export function criterionProblems(f: CriterionFormValues): string[] {
  const out: string[] = []
  if (!f.name.trim()) out.push('name')
  if (!f.category) out.push('category')
  if (!weightInRange(f.weight)) out.push('weight')
  if (!f.pass_if.trim()) out.push('passIf')
  return out
}

/** Active weight total once this criterion is saved (the edited one counts once). */
export function weightAfterSave(
  activeTotal: number,
  editing: { weight: number; is_active: boolean } | undefined,
  weight: number
) {
  return activeTotal - (editing?.is_active ? editing.weight : 0) + (weight || 0)
}

/** Share of each verdict, rounded (the overview's stacked bar). */
export function mixOf(counts: Record<AuditTab, number>) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  return (['OK', 'PARTIAL', 'NON', 'WAIT'] as const).map((tab) => ({
    tab,
    n: counts[tab],
    pct: total ? Math.round((counts[tab] / total) * 100) : 0,
  }))
}
