import type { Tone } from '@/modules/common/components/status-chip'
import { daysBetween } from '@/modules/obligations/model/detail.rules'
import type { Sector } from '@/modules/projects/model/types'
import type {
  PeriodCalendar,
  PeriodListItem,
  PeriodStatus,
  PlanFrequency,
  PlanPayload,
  PlanView,
} from './types'

const MONTHS: Record<PlanFrequency, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12,
}

const iso = (y: number, m: number, d: number) =>
  new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)

export const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000)
    .toISOString()
    .slice(0, 10)

// ── the plan form ──

export interface PlanForm {
  name: string
  fiscal_year: number
  frequency: PlanFrequency
  due_day: number
  /** Digits as typed. */
  grace_days: string
  annual_deadline: string
  sectors: Sector[]
  advance_days: number[]
}

export const DUE_DAYS = [5, 10, 15, 20, 25] as const
export const ADVANCE_DAYS = [30, 15, 7, 1] as const

export function blankPlan(year: number, sectors: readonly Sector[]): PlanForm {
  return {
    name: '',
    fiscal_year: year,
    frequency: 'MONTHLY',
    due_day: 20,
    grace_days: '0',
    annual_deadline: '',
    sectors: [...sectors],
    advance_days: [30, 15, 7],
  }
}

export const planFormOf = (p: PlanView): PlanForm => ({
  name: p.name,
  fiscal_year: p.fiscal_year,
  frequency: p.frequency,
  due_day: p.due_day,
  grace_days: String(p.grace_days),
  annual_deadline: p.annual_deadline,
  sectors: p.sectors,
  advance_days: p.advance_days,
})

export const planPayload = (f: PlanForm, publish: boolean): PlanPayload => ({
  ...f,
  name: f.name.trim(),
  grace_days: Number(f.grace_days || 0),
  publish,
})

export type PlanProblem = 'name' | 'annual' | 'sectors'

/** "ຍັງຕື່ມບໍ່ຄົບ" — in form order. */
export function planProblems(f: PlanForm): PlanProblem[] {
  const out: PlanProblem[] = []
  if (!f.name.trim()) out.push('name')
  if (
    !f.annual_deadline ||
    Number(f.annual_deadline.slice(0, 4)) < f.fiscal_year
  )
    out.push('annual')
  if (!f.sectors.length) out.push('sectors')
  return out
}

export interface CycleDraft {
  /** 0-based first month of the cycle. */
  month: number
  start: string
  end: string
  due: string
}

/**
 * "ງວດທີ່ຈະຖືກສ້າງ" — mirrors backend `planCycles`: due on `due_day` of the cycle's last month
 * (clamped); the yearly cycle on the annual deadline.
 */
export function planCycles(
  f: Pick<PlanForm, 'fiscal_year' | 'frequency' | 'due_day' | 'annual_deadline'>
): CycleDraft[] {
  const step = MONTHS[f.frequency]
  const y = f.fiscal_year
  const out: CycleDraft[] = []
  for (let m = 0; m < 12; m += step) {
    const last = m + step - 1
    const lastDay = new Date(Date.UTC(y, last + 1, 0)).getUTCDate()
    out.push({
      month: m,
      start: iso(y, m, 1),
      end: iso(y, last + 1, 0),
      due:
        f.frequency === 'YEARLY'
          ? f.annual_deadline
          : iso(y, last, Math.min(f.due_day, lastDay)),
    })
  }
  return out
}

// ── list / detail ──

export const PERIOD_TONE: Record<PeriodStatus, Tone> = {
  open: 'accent',
  overdue: 'bad',
  draft: 'muted',
  closed: 'ok',
}

/** "ເຫຼືອ N ມື້" / "ເກີນ N ມື້" / "ສຳເລັດ" and its colour. */
export function timeLeft(
  p: Pick<PeriodListItem, 'status' | 'due_date'>,
  today: string
): { kind: 'done' | 'late' | 'left'; days: number; tone: string } {
  if (p.status === 'closed')
    return { kind: 'done', days: 0, tone: 'text-(--tone-ok)' }
  const d = daysBetween(today, p.due_date)
  if (d < 0) return { kind: 'late', days: -d, tone: 'text-(--tone-bad)' }
  return { kind: 'left', days: d, tone: d <= 14 ? 'text-(--tone-warn)' : '' }
}

export const paidPct = (p: Pick<PeriodListItem, 'paid' | 'covered'>) =>
  p.covered ? Math.round((p.paid / p.covered) * 100) : 0

export type DeadlineKey = 'open' | 'remind' | 'due' | 'grace' | 'close'
export type DeadlineState = 'done' | 'now' | 'late' | 'next'

export interface Deadline {
  key: DeadlineKey
  date: string
  /** Days before the due date (reminders only). */
  days?: number
  state: DeadlineState
}

/**
 * The "ກຳນົດເວລາ" tab: the period opens, the reminders go out, it falls due, the grace ends,
 * and it closes. Past points are done; the first coming one is "now"; a passed due date with
 * money owed is late.
 */
export function deadlines(
  p: Pick<
    PeriodListItem,
    'period_start' | 'period_end' | 'due_date' | 'left' | 'closed_at'
  >,
  plan: Pick<PlanView, 'advance_days' | 'grace_days'>,
  today: string
): Deadline[] {
  const points: Omit<Deadline, 'state'>[] = [
    { key: 'open', date: p.period_start },
    ...[...plan.advance_days]
      .sort((a, b) => b - a)
      .map((days) => ({
        key: 'remind' as const,
        days,
        date: addDays(p.due_date, -days),
      })),
    { key: 'due', date: p.due_date },
    ...(plan.grace_days > 0
      ? [{ key: 'grace' as const, date: addDays(p.due_date, plan.grace_days) }]
      : []),
    { key: 'close', date: p.closed_at?.slice(0, 10) ?? p.period_end },
  ]
  let nowGiven = false
  return points.map((x) => {
    const passed =
      x.date <= today || (x.key === 'close' && Boolean(p.closed_at))
    if (x.key === 'due' && passed && p.left > 0 && !p.closed_at)
      return { ...x, state: 'late' }
    if (passed) return { ...x, state: 'done' }
    if (!nowGiven) {
      nowGiven = true
      return { ...x, state: 'now' }
    }
    return { ...x, state: 'next' }
  })
}

// ── calendars ──

export interface MonthCell {
  date: string
  day: number
  inMonth: boolean
}

/** A Monday-first month grid (`YYYY-MM`), padded to whole weeks with the neighbours' days. */
export function monthGrid(month: string): MonthCell[] {
  const [y, m] = month.split('-').map(Number)
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const len = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const total = Math.ceil((lead + len) / 7) * 7
  return Array.from({ length: total }, (_, i) => {
    const date = iso(y, m - 1, i - lead + 1)
    return {
      date,
      day: Number(date.slice(8)),
      inMonth: date.slice(0, 7) === month,
    }
  })
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  return iso(y, m - 1 + delta, 1).slice(0, 7)
}

export const monthRange = (month: string) => ({
  from: `${month}-01`,
  to: iso(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
})

export type EventTone = 'done' | 'late' | 'soon' | 'next'

export interface CalendarEvent {
  key: string
  kind: 'period' | 'obligation'
  id: string
  date: string
  label: string
  short: string
  /** Businesses for a period, the balance for an obligation. */
  covered?: number
  left?: number
  balance?: string
  status: string
  tone: EventTone
}

/** Periods first, then obligations, by date. "soon" = within 14 days. */
export function calendarEvents(
  c: PeriodCalendar,
  today: string
): CalendarEvent[] {
  const tone = (done: boolean, date: string): EventTone => {
    if (done) return 'done'
    const d = daysBetween(today, date)
    return d < 0 ? 'late' : d <= 14 ? 'soon' : 'next'
  }
  const periods: CalendarEvent[] = c.periods.map((p) => ({
    key: `p${p.id}`,
    kind: 'period',
    id: p.id,
    date: p.due_date,
    label: p.name,
    short: p.name,
    covered: p.covered,
    left: p.left,
    status: p.status,
    tone:
      p.status === 'overdue'
        ? 'late'
        : tone(p.status === 'closed' || p.left === 0, p.due_date),
  }))
  const obligations: CalendarEvent[] = c.obligations.map((o) => ({
    key: `o${o.id}`,
    kind: 'obligation',
    id: o.id,
    date: o.due_date,
    label: `${o.code} · ${o.company}`,
    short: o.company.split(' ').slice(-2).join(' '),
    balance: o.balance,
    status: o.status,
    tone: tone(o.status === 'CLOSED' || o.status === 'VERIFYING', o.due_date),
  }))
  return [...periods, ...obligations].sort((a, b) =>
    a.date.localeCompare(b.date)
  )
}
