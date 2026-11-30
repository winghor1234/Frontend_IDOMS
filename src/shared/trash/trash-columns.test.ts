import { describe, expect, it } from 'vitest'

import { daysUntilPurge } from './trash-columns'

/**
 * This number decides whether a row is rendered in amber. Retention is displayed but NOT yet
 * enforced, so today the countdown is only a promise — the moment a purge job ships, this is
 * the only warning a user gets before a record is gone for good. Worth pinning precisely.
 */
describe('daysUntilPurge', () => {
  const now = new Date('2026-08-05T10:00:00.000Z')

  it('rounds UP, so a row with most of a day left does not read as due today', () => {
    // 30 hours out is "in 2 days", not "in 1". Rounding down would tell someone their record
    // expires sooner than it does, and the whole point of the column is to be trusted.
    const purgeAfter = new Date('2026-08-06T16:00:00.000Z').toISOString()
    expect(daysUntilPurge(purgeAfter, now)).toBe(2)
  })

  it('counts a full retention window', () => {
    const purgeAfter = new Date('2026-09-04T10:00:00.000Z').toISOString()
    expect(daysUntilPurge(purgeAfter, now)).toBe(30)
  })

  it('returns 1 for anything inside the final day', () => {
    const purgeAfter = new Date('2026-08-06T09:00:00.000Z').toISOString()
    expect(daysUntilPurge(purgeAfter, now)).toBe(1)
  })

  it('goes to zero or negative once the date has passed', () => {
    expect(
      daysUntilPurge(new Date('2026-08-05T09:00:00.000Z').toISOString(), now)
    ).toBe(0)
    expect(
      daysUntilPurge(new Date('2026-08-01T10:00:00.000Z').toISOString(), now)
    ).toBe(-4)
  })

  it('treats an unparseable date as never expiring rather than as overdue', () => {
    // A malformed timestamp must not render a live record as "any time now" in alarming amber.
    expect(daysUntilPurge('not-a-date', now)).toBe(Number.POSITIVE_INFINITY)
    expect(daysUntilPurge('', now)).toBe(Number.POSITIVE_INFINITY)
  })
})
