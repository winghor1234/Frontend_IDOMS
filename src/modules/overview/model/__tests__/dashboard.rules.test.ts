import { describe, expect, it } from 'vitest'

import {
  filterTasks,
  millions,
  monthBars,
  personaOf,
  slaOf,
  slaPct,
  taskTone,
} from '../dashboard.rules'
import type { DashboardTask } from '../types'

const can =
  (...codes: string[]) =>
  (c: string) =>
    codes.includes(c)

const task = (over: Partial<DashboardTask>): DashboardTask => ({
  key: 'k',
  kind: 'APPROVAL',
  ref_id: '1',
  code: 'OB-2612-0001',
  label: 'ແສງດາວ',
  detail: null,
  step: null,
  amount: null,
  count: null,
  start: '2026-12-10',
  due: '2026-12-20',
  bucket: 'week',
  used: 8,
  total: 10,
  late_days: 0,
  claimable: false,
  ...over,
})

describe('dashboard rules', () => {
  it('picks the persona from permissions', () => {
    expect(personaOf(can('obligations.manage', 'payments.record'))).toBe(
      'officer'
    )
    expect(personaOf(can('payments.verify'))).toBe('finance')
    expect(personaOf(can('complaints.manage', 'complaints.work'))).toBe(
      'complaint'
    )
    expect(personaOf(can('obligations.review', 'audits.manage'))).toBe(
      'approver'
    )
    expect(personaOf(can('audits.manage'))).toBe('auditor')
    expect(personaOf(can('obligations.read'))).toBe('exec')
    expect(
      personaOf(
        can('obligations.manage', 'payments.verify', 'complaints.manage')
      )
    ).toBe('admin')
  })

  it('describes the deadline', () => {
    expect(slaOf(task({ bucket: 'over', late_days: 3 }))).toEqual({
      key: 'late',
      n: 3,
    })
    expect(slaOf(task({ bucket: 'today' }))).toEqual({ key: 'today', n: 0 })
    expect(slaOf(task({ used: 8, total: 10 }))).toEqual({ key: 'left', n: 2 })
    expect(taskTone(task({ bucket: 'over' }))).toBe('bad')
    expect(taskTone(task({ bucket: 'today' }))).toBe('warn')
    expect(taskTone(task({ bucket: 'later' }))).toBeNull()
    expect(slaPct(task({ used: 15, total: 10 }))).toBe(100)
  })

  it('filters tasks by tab and search', () => {
    const items = [
      task({ key: 'a', bucket: 'over' }),
      task({ key: 'b', label: 'ດອກຈຳປາ', code: 'PM-1' }),
    ]
    expect(filterTasks(items, 'over', '').map((t) => t.key)).toEqual(['a'])
    expect(filterTasks(items, 'all', 'pm-1').map((t) => t.key)).toEqual(['b'])
    expect(filterTasks(items, 'all', 'ດອກ').map((t) => t.key)).toEqual(['b'])
  })

  it('scales the money bars and shows millions', () => {
    const bars = monthBars([
      { month: '2026-11', received: '64000000', pending: '0' },
      { month: '2026-12', received: '0', pending: '32000000' },
    ])
    expect(bars.map((b) => [b.receivedPct, b.pendingPct])).toEqual([
      [100, 0],
      [0, 50],
    ])
    expect(millions(22_400_000)).toBe('22.4')
  })
})
