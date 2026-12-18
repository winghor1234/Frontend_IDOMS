import type { Tone } from '@/modules/common/components/status-chip'
import type { BucketTab, DashboardTask } from './types'

/** The design's 7 dashboards, picked from PERMISSIONS (not role names) so custom roles work too. */
export type Persona =
  | 'admin'
  | 'officer'
  | 'approver'
  | 'finance'
  | 'auditor'
  | 'complaint'
  | 'exec'

/**
 * One desk (tracking / finance / complaint intake) → its dashboard; several → admin. Without a
 * desk: deciding approvals → approver, auditing → auditor, nothing to do → executive (read-only).
 */
export function personaOf(has: (code: string) => boolean): Persona {
  const desks: Persona[] = []
  if (has('obligations.manage')) desks.push('officer')
  if (has('payments.verify')) desks.push('finance')
  if (has('complaints.manage')) desks.push('complaint')
  if (desks.length > 1) return 'admin'
  if (desks[0]) return desks[0]
  if (has('obligations.review') || has('obligations.approve')) return 'approver'
  if (has('audits.manage')) return 'auditor'
  return 'exec'
}

/** Colour of a task's deadline: late = red, due today = amber. */
export function taskTone(t: Pick<DashboardTask, 'bucket'>): Tone | null {
  if (t.bucket === 'over') return 'bad'
  return t.bucket === 'today' ? 'warn' : null
}

/** "ເກີນ 3 ມື້" / "ມື້ນີ້" / "ເຫຼືອ 4 ມື້". */
export function slaOf(
  t: Pick<DashboardTask, 'bucket' | 'late_days' | 'used' | 'total'>
): {
  key: 'late' | 'today' | 'left'
  n: number
} {
  if (t.bucket === 'over') return { key: 'late', n: t.late_days }
  if (t.bucket === 'today') return { key: 'today', n: 0 }
  return { key: 'left', n: Math.max(0, t.total - t.used) }
}

/** The SLA bar's width in %. */
export const slaPct = (t: Pick<DashboardTask, 'used' | 'total'>) =>
  Math.min(100, Math.round((t.used / Math.max(1, t.total)) * 100))

/** The tab + search filter of "ວຽກຂອງຂ້ອຍ" (code, business or title). */
export function filterTasks(
  items: readonly DashboardTask[],
  tab: BucketTab,
  q: string
): DashboardTask[] {
  const needle = q.trim().toLowerCase()
  return items.filter(
    (t) =>
      (tab === 'all' || t.bucket === tab) &&
      (!needle ||
        `${t.code ?? ''} ${t.label ?? ''}`.toLowerCase().includes(needle))
  )
}

/** Bar heights (in % of the tallest month) of received + still owed. */
export function monthBars(
  months: readonly { month: string; received: string; pending: string }[]
) {
  const total = (m: { received: string; pending: string }) =>
    Number(m.received) + Number(m.pending)
  const max = Math.max(0, ...months.map(total))
  const pct = (n: number) => (max > 0 ? Math.round((n / max) * 100) : 0)
  return months.map((m) => ({
    month: m.month,
    received: Number(m.received),
    pending: Number(m.pending),
    total: total(m),
    receivedPct: pct(Number(m.received)),
    pendingPct: pct(Number(m.pending)),
  }))
}

/** Millions of kip with one decimal at most (the chart's unit). */
export const millions = (n: number) => String(Math.round(n / 100_000) / 10)
