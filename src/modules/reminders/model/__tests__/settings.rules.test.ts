import { describe, expect, it } from 'vitest'
import {
  pointLabel,
  sameRules,
  silentRules,
  toggleChannel,
} from '../settings.rules'
import type { ReminderRule } from '../types'

const rule = (patch: Partial<ReminderRule> = {}): ReminderRule => ({
  offset_days: 7,
  is_active: true,
  channels: ['SMS'],
  template_code: 'NEAR_DUE',
  ...patch,
})

describe('reminder settings rules', () => {
  it('flags only active points with no channel', () => {
    const rules = [
      rule({ channels: [] }),
      rule({ offset_days: -7, is_active: false, channels: [] }),
      rule({ offset_days: 30 }),
    ]
    expect(silentRules(rules).map((r) => r.offset_days)).toEqual([7])
  })

  it('toggles a channel and keeps SMS before EMAIL', () => {
    expect(toggleChannel(['EMAIL'], 'SMS')).toEqual(['SMS', 'EMAIL'])
    expect(toggleChannel(['SMS', 'EMAIL'], 'SMS')).toEqual(['EMAIL'])
  })

  it('compares rule sets by value', () => {
    expect(sameRules([rule()], [rule()])).toBe(true)
    expect(sameRules([rule()], [rule({ is_active: false })])).toBe(false)
  })

  it('labels before / after the due date', () => {
    expect(pointLabel(15)).toEqual({ key: 'before', count: 15 })
    expect(pointLabel(-1)).toEqual({ key: 'after', count: 1 })
  })
})
