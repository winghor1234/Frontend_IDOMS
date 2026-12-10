import { describe, expect, it } from 'vitest'
import {
  daysBetween,
  dueNote,
  holderOf,
  returnEntry,
  submitGap,
  workPath,
} from '../detail.rules'
import type { ObligationHistoryEntry, ObligationStatus } from '../types'

const row = (
  id: string,
  to: ObligationStatus,
  at: string
): ObligationHistoryEntry => ({
  id,
  from_status: null,
  to_status: to,
  action: 'X',
  note: id === 'r' ? 'fix the amount' : null,
  actor: null,
  created_at: at,
})

describe('holderOf', () => {
  const base = { approval: null, certificate: null }
  it('follows the status', () => {
    expect(holderOf({ ...base, status: 'DRAFT' })).toBe('tracking')
    expect(holderOf({ ...base, status: 'REVIEW' })).toBe('inspection')
    expect(holderOf({ ...base, status: 'VERIFYING' })).toBe('finance')
    expect(holderOf({ ...base, status: 'CANCELLED' })).toBe('none')
  })
  it('a list row (no approval / certificate known) follows the status', () => {
    expect(holderOf({ status: 'NOTIFIED' })).toBe('tracking')
    expect(holderOf({ status: 'CLOSED' })).toBe('none')
  })
  it('a pending approval waits on inspection', () => {
    const approval = {} as never
    expect(holderOf({ ...base, approval, status: 'COLLECTING' })).toBe(
      'inspection'
    )
  })
  it('closed: tracking prepares, the head signs, then nobody', () => {
    expect(holderOf({ ...base, status: 'CLOSED' })).toBe('tracking')
    const cert = (status: 'PENDING_SIGN' | 'ISSUED') => ({
      id: '1',
      code: 'CT',
      status,
    })
    expect(
      holderOf({ ...base, status: 'CLOSED', certificate: cert('PENDING_SIGN') })
    ).toBe('inspection')
    expect(
      holderOf({ ...base, status: 'CLOSED', certificate: cert('ISSUED') })
    ).toBe('none')
  })
})

describe('dueNote', () => {
  const today = '2026-12-09'
  it('counts days left, today and late while open', () => {
    expect(daysBetween(today, '2026-12-20')).toBe(11)
    expect(
      dueNote({ status: 'NOTIFIED', due_date: '2026-12-20' }, today)
    ).toEqual({ kind: 'left', days: 11 })
    expect(dueNote({ status: 'COLLECTING', due_date: today }, today)).toEqual({
      kind: 'today',
      days: 0,
    })
    expect(
      dueNote({ status: 'ESCALATED', due_date: '2026-12-06' }, today)
    ).toEqual({ kind: 'late', days: 3 })
  })
  it('says nothing for drafts and closed ones', () => {
    expect(
      dueNote({ status: 'DRAFT', due_date: '2026-12-01' }, today)
    ).toBeNull()
    expect(
      dueNote({ status: 'CLOSED', due_date: '2026-12-01' }, today)
    ).toBeNull()
  })
})

describe('workPath', () => {
  const history = [
    row('c', 'NOTIFIED', '2026-12-03'),
    row('b', 'REVIEW', '2026-12-02'),
    row('r', 'RETURNED', '2026-12-01T12:00'),
    row('a', 'DRAFT', '2026-12-01'),
  ]
  it('marks done / now / todo and finds the first row of each stage', () => {
    const path = workPath(history, 2)
    expect(path.map((s) => s.state)).toEqual([
      'done',
      'done',
      'now',
      'todo',
      'todo',
      'todo',
    ])
    expect(path[0]?.entry?.id).toBe('a')
    expect(path[2]?.entry?.id).toBe('c')
    expect(path[3]?.entry).toBeNull()
  })
  it('returnEntry gives the latest send-back while RETURNED', () => {
    expect(returnEntry({ status: 'RETURNED', history })?.note).toBe(
      'fix the amount'
    )
    expect(returnEntry({ status: 'NOTIFIED', history })).toBeNull()
  })
})

describe('submitGap', () => {
  it('needs an amount, then evidence', () => {
    const doc = {} as never
    expect(submitGap({ amount: '0', documents: [doc] })).toBe('amountRequired')
    expect(submitGap({ amount: '10', documents: [] })).toBe('evidenceRequired')
    expect(submitGap({ amount: '10', documents: [doc] })).toBeNull()
  })
})
