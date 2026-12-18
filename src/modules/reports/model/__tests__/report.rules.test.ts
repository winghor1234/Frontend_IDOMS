import { describe, expect, it } from 'vitest'

import {
  COLUMNS,
  fileNameOf,
  groupsOf,
  kpisOf,
  millions,
  overviewOf,
  rowsFor,
  sortRows,
} from '../report.rules'
import type { ReportRow } from '../types'

const row = (over: Partial<ReportRow>): ReportRow => ({
  project_id: '1',
  code: 'PRJ-0001',
  name: 'A',
  company: 'Co',
  tin: '1',
  sector: 'ENERGY',
  province: 'ຈຳປາສັກ',
  district: null,
  compliance: 'WAIT',
  score: null,
  billed: '0',
  paid: '0',
  pending: '0',
  owed: '0',
  chased: 0,
  overdue: '0',
  overdue_days: 0,
  verified: '0',
  verifying: '0',
  main_bank: null,
  sent: 0,
  failed: 0,
  channels: [],
  ...over,
})

const a = row({
  project_id: '1',
  name: 'Beta',
  billed: '300000000',
  paid: '100000000',
  owed: '200000000',
  overdue: '200000000',
  overdue_days: 20,
  chased: 3,
})
const b = row({
  project_id: '2',
  name: 'Alpha',
  sector: 'MINING',
  province: null,
  billed: '100000000',
  paid: '100000000',
  sent: 4,
  failed: 1,
})

describe('report rules', () => {
  it('shows money in millions', () => {
    expect(millions(12_345_678)).toBe('12.3')
    expect(millions(1_234_000_000)).toBe('1,234')
  })

  it('lists only late businesses in the overdue report and sorts by name', () => {
    expect(rowsFor('OVERDUE', [a, b]).map((r) => r.name)).toEqual(['Beta'])
    expect(sortRows([a, b], 'asc').map((r) => r.name)).toEqual([
      'Alpha',
      'Beta',
    ])
    expect(sortRows([a, b]).map((r) => r.name)).toEqual(['Beta', 'Alpha'])
  })

  it('totals every page in the table', () => {
    const [billed, paid, owed, chased] = COLUMNS.OBLIGATION
    expect(billed?.total([a, b])).toEqual({ t: 'money', v: 400_000_000 })
    expect(paid?.cell(a)).toEqual({ t: 'money', v: 100_000_000 })
    expect(owed?.total([a, b])).toEqual({ t: 'money', v: 200_000_000 })
    expect(chased?.total([a, b])).toEqual({ t: 'times', v: 3 })
    expect(COLUMNS.OVERDUE[3]?.cell(a)).toEqual({ t: 'level', v: true })
    expect(COLUMNS.NOTIFICATION[2]?.total([a, b])).toEqual({ t: 'pct', v: 75 })
  })

  it('builds the KPI tiles', () => {
    const [billed, paid] = kpisOf('OBLIGATION', [a, b])
    expect(billed?.value).toEqual({ t: 'money', v: 400_000_000 })
    expect(paid?.params).toEqual({ pct: 50 })
    expect(kpisOf('OVERDUE', [a])[2]?.value).toEqual({ t: 'days', v: 20 })
  })

  it('groups bars biggest first', () => {
    const g = groupsOf('OBLIGATION', [a, b], 'sector')
    expect(g.map((x) => [x.key, x.parts])).toEqual([
      ['ENERGY', [100_000_000, 0, 200_000_000]],
      ['MINING', [100_000_000, 0, 0]],
    ])
    expect(groupsOf('BUSINESS', [a, b], 'province').map((x) => x.key)).toEqual([
      'ຈຳປາສັກ',
      '',
    ])
  })

  it('sums the overview and names files', () => {
    const o = overviewOf([a, b])
    expect([o.billed, o.paid, o.paidPct, o.owed, o.score]).toEqual([
      400_000_000,
      200_000_000,
      50,
      200_000_000,
      null,
    ])
    expect(o.compliance.find((c) => c.key === 'WAIT')?.pct).toBe(100)
    expect(fileNameOf('OVERDUE', 'PDF', 2026, 3)).toBe(
      'report-overdue-2026-q3.pdf'
    )
  })
})
