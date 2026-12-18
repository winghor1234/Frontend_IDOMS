import type { KpiTone } from '@/modules/common/components/kpi-card'
import type { Compliance, GroupBy, ReportKind, ReportRow } from './types'

/** More than this many days late = "ທວງຂັ້ນສູງ" (backend `ESCALATE_AFTER_DAYS`). */
export const ESCALATE_AFTER_DAYS = 14

export const num = (v: string | number): number => Number(v)
export const sumOf = (
  rows: readonly ReportRow[],
  f: (r: ReportRow) => number
): number => rows.reduce((a, r) => a + f(r), 0)
export const percent = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 100) : 0
/** `12_345_678` → `12.3` (the design shows money in millions of kip). */
export const millions = (kip: number): string =>
  (Math.round(kip / 100_000) / 10).toLocaleString('en-US')
export const escalated = (days: number): boolean => days > ESCALATE_AFTER_DAYS

/** The businesses a report lists: only the late ones in the overdue report. */
export const rowsFor = (
  kind: ReportKind,
  rows: readonly ReportRow[]
): ReportRow[] =>
  kind === 'OVERDUE' ? rows.filter((r) => num(r.overdue) > 0) : [...rows]

export const sortRows = (
  rows: ReportRow[],
  dir?: 'asc' | 'desc'
): ReportRow[] =>
  dir
    ? [...rows].sort(
        (a, b) => a.name.localeCompare(b.name) * (dir === 'asc' ? 1 : -1)
      )
    : rows

// ─── table cells ────────────────────────────────────────────────────────────

/** A value and how to show it; the page turns it into text. */
export type Cell =
  | { t: 'money'; v: number }
  | { t: 'pct'; v: number | null }
  | { t: 'times'; v: number }
  | { t: 'days'; v: number }
  | { t: 'num'; v: number }
  | { t: 'text'; v: string | null }
  | { t: 'comp'; v: Compliance }
  | { t: 'level'; v: boolean }
  | { t: 'count'; key: string; v: number }

export interface Column {
  head: string
  cell: (r: ReportRow) => Cell
  total: (rows: ReportRow[]) => Cell
}

const money = (head: string, f: (r: ReportRow) => number): Column => ({
  head,
  cell: (r) => ({ t: 'money', v: f(r) }),
  total: (rows) => ({ t: 'money', v: sumOf(rows, f) }),
})
const times = (head: string): Column => ({
  head,
  cell: (r) => ({ t: 'times', v: r.chased }),
  total: (rows) => ({ t: 'times', v: sumOf(rows, (r) => r.chased) }),
})
const scored = (rows: ReportRow[]) => rows.filter((r) => r.score !== null)
export const averageScore = (rows: ReportRow[]): number | null => {
  const s = scored(rows)
  return s.length ? Math.round(sumOf(s, (r) => r.score ?? 0) / s.length) : null
}
const score: Column = {
  head: 'score',
  cell: (r) => ({ t: 'pct', v: r.score }),
  total: (rows) => ({ t: 'pct', v: averageScore(rows) }),
}
const countOf = (rows: ReportRow[], c: Compliance) =>
  rows.filter((r) => r.compliance === c).length
const status = (head: string, total: Compliance, key: string): Column => ({
  head,
  cell: (r) => ({ t: 'comp', v: r.compliance }),
  total: (rows) => ({ t: 'count', key, v: countOf(rows, total) }),
})
const collected = (r: ReportRow) => percent(num(r.verified), num(r.billed))
const delivered = (r: ReportRow) => percent(r.sent - r.failed, r.sent)

/** The four columns after "ໜ່ວຍທຸລະກິດ", as in the design. */
export const COLUMNS: Record<ReportKind, Column[]> = {
  BUSINESS: [
    {
      head: 'district',
      cell: (r) => ({ t: 'text', v: r.district }),
      total: () => ({ t: 'text', v: null }),
    },
    score,
    money('owed', (r) => num(r.owed)),
    status('compliance', 'OK', 'totalOk'),
  ],
  OBLIGATION: [
    money('billed', (r) => num(r.billed)),
    money('paid', (r) => num(r.paid)),
    money('owed', (r) => num(r.owed)),
    times('chased'),
  ],
  PAYMENT: [
    money('verified', (r) => num(r.verified)),
    money('verifying', (r) => num(r.verifying)),
    {
      head: 'rate',
      cell: (r) => ({ t: 'pct', v: collected(r) }),
      total: (rows) => ({
        t: 'pct',
        v: percent(
          sumOf(rows, (r) => num(r.verified)),
          sumOf(rows, (r) => num(r.billed))
        ),
      }),
    },
    {
      head: 'bank',
      cell: (r) => ({ t: 'text', v: r.main_bank }),
      total: () => ({ t: 'text', v: null }),
    },
  ],
  COMPLIANCE: [
    score,
    {
      head: 'lastYear',
      cell: () => ({ t: 'pct', v: null }),
      total: () => ({ t: 'pct', v: null }),
    },
    {
      head: 'change',
      cell: () => ({ t: 'text', v: null }),
      total: () => ({ t: 'text', v: null }),
    },
    {
      head: 'compliance',
      cell: (r) => ({ t: 'comp', v: r.compliance }),
      total: (rows) => ({
        t: 'count',
        key: 'totalScored',
        v: scored(rows).length,
      }),
    },
  ],
  AUDIT: [
    {
      head: 'auditDate',
      cell: () => ({ t: 'text', v: null }),
      total: () => ({ t: 'text', v: null }),
    },
    {
      head: 'findings',
      cell: () => ({ t: 'text', v: null }),
      total: () => ({ t: 'text', v: null }),
    },
    score,
    status('result', 'WAIT', 'totalWaiting'),
  ],
  OVERDUE: [
    money('overdue', (r) => num(r.overdue)),
    {
      head: 'days',
      cell: (r) => ({ t: 'days', v: r.overdue_days }),
      total: (rows) => ({
        t: 'days',
        v: Math.max(0, ...rows.map((r) => r.overdue_days)),
      }),
    },
    times('chased'),
    {
      head: 'level',
      cell: (r) => ({ t: 'level', v: escalated(r.overdue_days) }),
      total: () => ({ t: 'text', v: null }),
    },
  ],
  NOTIFICATION: [
    {
      head: 'sent',
      cell: (r) => ({ t: 'num', v: r.sent }),
      total: (rows) => ({ t: 'num', v: sumOf(rows, (r) => r.sent) }),
    },
    {
      head: 'failed',
      cell: (r) => ({ t: 'num', v: r.failed }),
      total: (rows) => ({ t: 'num', v: sumOf(rows, (r) => r.failed) }),
    },
    {
      head: 'delivered',
      cell: (r) => ({ t: 'pct', v: delivered(r) }),
      total: (rows) => ({
        t: 'pct',
        v: percent(
          sumOf(rows, (r) => r.sent - r.failed),
          sumOf(rows, (r) => r.sent)
        ),
      }),
    },
    {
      head: 'channels',
      cell: (r) => ({ t: 'text', v: r.channels.join(' + ') || null }),
      total: () => ({ t: 'text', v: null }),
    },
  ],
}

// ─── KPI tiles ──────────────────────────────────────────────────────────────

export interface Kpi {
  label: string
  value: Cell
  sub: string
  params?: Record<string, string | number>
  tone?: KpiTone
}

const total = (rows: ReportRow[], f: (r: ReportRow) => number) => sumOf(rows, f)

export function kpisOf(kind: ReportKind, rows: ReportRow[]): Kpi[] {
  const billed = total(rows, (r) => num(r.billed))
  const verified = total(rows, (r) => num(r.verified))
  const sent = total(rows, (r) => r.sent)
  const failed = total(rows, (r) => r.failed)
  const n = rows.length
  const ok = countOf(rows, 'OK')
  const avg = averageScore(rows)
  switch (kind) {
    case 'BUSINESS':
      return [
        { label: 'businesses', value: { t: 'num', v: n }, sub: 'byFilters' },
        {
          label: 'compliant',
          value: { t: 'num', v: ok },
          sub: 'pctOf',
          params: { pct: percent(ok, n) },
          tone: 'accent',
        },
        {
          label: 'nonCompliant',
          value: { t: 'num', v: countOf(rows, 'NON') },
          sub: 'toFollow',
          tone: 'bad',
        },
        {
          label: 'waiting',
          value: { t: 'num', v: countOf(rows, 'WAIT') },
          sub: 'notAssessed',
          tone: 'ink',
        },
      ]
    case 'OBLIGATION': {
      const paid = total(rows, (r) => num(r.paid))
      return [
        {
          label: 'billed',
          value: { t: 'money', v: billed },
          sub: 'inPeriod',
          tone: 'ink',
        },
        {
          label: 'paid',
          value: { t: 'money', v: paid },
          sub: 'ofBilled',
          params: { pct: percent(paid, billed) },
          tone: 'accent',
        },
        {
          label: 'pending',
          value: { t: 'money', v: total(rows, (r) => num(r.pending)) },
          sub: 'atFinance',
          tone: 'info',
        },
        {
          label: 'owed',
          value: { t: 'money', v: total(rows, (r) => num(r.owed)) },
          sub: 'chasedTimes',
          params: { n: total(rows, (r) => r.chased) },
          tone: 'bad',
        },
      ]
    }
    case 'PAYMENT':
      return [
        {
          label: 'verified',
          value: { t: 'money', v: verified },
          sub: 'receiptIssued',
          tone: 'accent',
        },
        {
          label: 'verifying',
          value: { t: 'money', v: total(rows, (r) => num(r.verifying)) },
          sub: 'items',
          params: { n: rows.filter((r) => num(r.verifying) > 0).length },
          tone: 'info',
        },
        {
          label: 'rate',
          value: { t: 'pct', v: percent(verified, billed) },
          sub: 'vsBilled',
          tone: 'ink',
        },
        {
          label: 'fullyPaid',
          value: {
            t: 'num',
            v: rows.filter(
              (r) => num(r.billed) > 0 && num(r.owed) + num(r.pending) === 0
            ).length,
          },
          sub: 'ofN',
          params: { n },
          tone: 'ink',
        },
      ]
    case 'COMPLIANCE':
      return [
        {
          label: 'avgScore',
          value: { t: 'pct', v: avg },
          sub: 'assessedN',
          params: { n: scored(rows).length },
          tone: 'ink',
        },
        {
          label: 'compliant',
          value: { t: 'num', v: ok },
          sub: 'band80',
          tone: 'accent',
        },
        {
          label: 'partial',
          value: { t: 'num', v: countOf(rows, 'PARTIAL') },
          sub: 'band60',
          tone: 'warn',
        },
        {
          label: 'nonCompliant',
          value: { t: 'num', v: countOf(rows, 'NON') },
          sub: 'bandLow',
          tone: 'bad',
        },
      ]
    case 'AUDIT':
      return [
        {
          label: 'audited',
          value: { t: 'num', v: scored(rows).length },
          sub: 'thisYear',
          tone: 'ink',
        },
        {
          label: 'auditWaiting',
          value: { t: 'num', v: countOf(rows, 'WAIT') },
          sub: 'noResult',
          tone: 'info',
        },
        {
          label: 'findings',
          value: { t: 'num', v: 0 },
          sub: 'allLevels',
          tone: 'warn',
        },
        {
          label: 'failedAudit',
          value: { t: 'num', v: countOf(rows, 'NON') },
          sub: 'reaudit',
          tone: 'bad',
        },
      ]
    case 'OVERDUE':
      return [
        {
          label: 'overdue',
          value: { t: 'money', v: total(rows, (r) => num(r.overdue)) },
          sub: 'asOfToday',
          tone: 'bad',
        },
        {
          label: 'businesses',
          value: { t: 'num', v: n },
          sub: 'withOverdue',
          tone: 'ink',
        },
        {
          label: 'longest',
          value: {
            t: 'days',
            v: Math.max(0, ...rows.map((r) => r.overdue_days)),
          },
          sub: 'sinceDue',
          tone: 'warn',
        },
        {
          label: 'escalate',
          value: {
            t: 'num',
            v: rows.filter((r) => escalated(r.overdue_days)).length,
          },
          sub: 'over14',
          tone: 'ink',
        },
      ]
    case 'NOTIFICATION':
      return [
        {
          label: 'sent',
          value: { t: 'num', v: sent },
          sub: 'smsEmail',
          tone: 'ink',
        },
        {
          label: 'delivered',
          value: { t: 'num', v: sent - failed },
          sub: 'pctOf',
          params: { pct: percent(sent - failed, sent) },
          tone: 'accent',
        },
        {
          label: 'failed',
          value: { t: 'num', v: failed },
          sub: 'toResend',
          tone: 'bad',
        },
        {
          label: 'perBusiness',
          value: { t: 'num', v: n ? Math.round(sent / n) : 0 },
          sub: 'messages',
          tone: 'ink',
        },
      ]
  }
}

// ─── group chart ────────────────────────────────────────────────────────────

export type SegmentTone = 'brand' | 'violet' | 'amber' | 'red' | 'grey'
export type ChartMode = 'comp' | 'money' | 'over' | 'ntf'

export const MODE: Record<ReportKind, ChartMode> = {
  BUSINESS: 'comp',
  OBLIGATION: 'money',
  PAYMENT: 'money',
  COMPLIANCE: 'comp',
  AUDIT: 'comp',
  OVERDUE: 'over',
  NOTIFICATION: 'ntf',
}

/** Each bar's segments: legend key, colour and the value one business adds. */
export const SEGMENTS: Record<
  ChartMode,
  { key: string; tone: SegmentTone; of: (r: ReportRow) => number }[]
> = {
  comp: [
    { key: 'OK', tone: 'brand', of: (r) => +(r.compliance === 'OK') },
    { key: 'PARTIAL', tone: 'amber', of: (r) => +(r.compliance === 'PARTIAL') },
    { key: 'NON', tone: 'red', of: (r) => +(r.compliance === 'NON') },
    { key: 'WAIT', tone: 'grey', of: (r) => +(r.compliance === 'WAIT') },
  ],
  money: [
    { key: 'paid', tone: 'brand', of: (r) => num(r.paid) },
    { key: 'pending', tone: 'violet', of: (r) => num(r.pending) },
    { key: 'owed', tone: 'amber', of: (r) => num(r.owed) },
  ],
  over: [
    {
      key: 'collecting',
      tone: 'amber',
      of: (r) => (escalated(r.overdue_days) ? 0 : num(r.overdue)),
    },
    {
      key: 'escalated',
      tone: 'red',
      of: (r) => (escalated(r.overdue_days) ? num(r.overdue) : 0),
    },
  ],
  ntf: [
    { key: 'delivered', tone: 'brand', of: (r) => r.sent - r.failed },
    { key: 'failed', tone: 'red', of: (r) => r.failed },
  ],
}

export interface Group {
  key: string
  parts: number[]
  total: number
}

/** Bars by sector or province, biggest first; "not set" provinces share one bar. */
export function groupsOf(
  kind: ReportKind,
  rows: ReportRow[],
  by: GroupBy
): Group[] {
  const segs = SEGMENTS[MODE[kind]]
  const map = new Map<string, number[]>()
  for (const r of rows) {
    const key = by === 'sector' ? r.sector : (r.province ?? '')
    const parts = map.get(key) ?? segs.map(() => 0)
    segs.forEach((s, i) => {
      parts[i] = (parts[i] ?? 0) + s.of(r)
    })
    map.set(key, parts)
  }
  return [...map]
    .map(([key, parts]) => ({
      key,
      parts,
      total: parts.reduce((a, b) => a + b, 0),
    }))
    .sort((a, b) => b.total - a.total)
}

/** A segment's width in % of the biggest bar. */
export const widthOf = (v: number, max: number): number =>
  max > 0 ? Math.round((v / max) * 1000) / 10 : 0

// ─── overview ───────────────────────────────────────────────────────────────

export function overviewOf(rows: ReportRow[]) {
  const billed = sumOf(rows, (r) => num(r.billed))
  const paid = sumOf(rows, (r) => num(r.paid))
  return {
    billed,
    paid,
    paidPct: percent(paid, billed),
    owed: sumOf(rows, (r) => num(r.owed)),
    overdue: sumOf(rows, (r) => num(r.overdue)),
    score: averageScore(rows),
    nonCompliant: countOf(rows, 'NON'),
    compliance: (['OK', 'PARTIAL', 'NON', 'WAIT'] as const).map((c) => ({
      key: c,
      n: countOf(rows, c),
      pct: percent(countOf(rows, c), rows.length),
    })),
  }
}

/** The export's file name (mirrors the backend). */
export const fileNameOf = (
  kind: ReportKind,
  format: 'XLSX' | 'PDF',
  year: number,
  quarter?: number
): string =>
  `report-${kind.toLowerCase()}-${year}${quarter ? `-q${quarter}` : ''}.${format === 'XLSX' ? 'xlsx' : 'pdf'}`
