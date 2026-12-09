import { describe, expect, it } from 'vitest'
import { matchesTrack, trackTotals } from '../track.rules'

const today = '2026-12-09'
const late = {
  status: 'COLLECTING' as const,
  due_date: '2026-12-05',
  balance: '100',
}
const soon = {
  status: 'NOTIFIED' as const,
  due_date: '2026-12-20',
  balance: '50',
}
const escalated = {
  status: 'ESCALATED' as const,
  due_date: '2026-11-14',
  balance: '7',
}
const far = {
  status: 'NOTIFIED' as const,
  due_date: '2027-03-01',
  balance: '1',
}

const rows = [late, soon, escalated, far]

describe('track filters', () => {
  it('late / soon / escalated', () => {
    expect(matchesTrack('late', late, today)).toBe(true)
    expect(matchesTrack('soon', soon, today)).toBe(true)
    expect(matchesTrack('soon', far, today)).toBe(false)
    expect(matchesTrack('escalated', escalated, today)).toBe(true)
  })
  it('totals count and owed balance per tile', () => {
    const t = trackTotals(rows, today)
    expect(t.all).toEqual({ count: 4, amount: 158 })
    expect(t.late).toEqual({ count: 2, amount: 107 })
    expect(t.soon).toEqual({ count: 1, amount: 50 })
    expect(t.escalated).toEqual({ count: 1, amount: 7 })
  })
})
