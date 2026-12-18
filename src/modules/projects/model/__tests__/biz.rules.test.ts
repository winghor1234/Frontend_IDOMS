import { describe, expect, it } from 'vitest'
import type { ObligationListItem } from '@/modules/obligations/model/types'
import {
  completeness,
  daysLeft,
  isExpiring,
  listParams,
  looksSwapped,
  mapPoints,
  upcomingDues,
} from '../biz.rules'
import type { ProjectListItem } from '../types'

describe('listParams', () => {
  it('maps each tab to its filter and pages by 20', () => {
    expect(listParams({})).toMatchObject({
      sort: 'company_name',
      order: 'asc',
      offset: 0,
    })
    expect(listParams({ tab: 'active' }).status).toBe('ACTIVE')
    expect(listParams({ tab: 'suspended' }).status).toBe('SUSPENDED')
    expect(listParams({ tab: 'pending' }).status).toBe('PENDING_REVIEW')
    expect(listParams({ tab: 'draft' }).status).toBe('DRAFT,RETURNED')
    expect(listParams({ tab: 'non' }).compliance).toBe('NON')
    expect(listParams({ compliance: 'WAIT' }).compliance).toBe('WAIT')
    expect(listParams({ tab: 'non', compliance: 'OK' }).compliance).toBe('NON')
    expect(listParams({ tab: 'expiring' })).toMatchObject({
      expiring_within_days: 90,
    })
    expect(listParams({ page: 3, desc: true })).toMatchObject({
      offset: 40,
      order: 'desc',
    })
  })

  it('drops a blank search', () => {
    expect(listParams({ q: '  ' }).q).toBeUndefined()
  })
})

describe('license days', () => {
  const today = new Date('2026-12-10T15:00:00Z')
  it('counts whole days from today', () => {
    expect(daysLeft('2026-12-10', today)).toBe(0)
    expect(daysLeft('2027-01-20', today)).toBe(41)
    expect(daysLeft(null, today)).toBeNull()
  })
  it('flags 90 days or less, expired included', () => {
    expect(isExpiring(90)).toBe(true)
    expect(isExpiring(-3)).toBe(true)
    expect(isExpiring(91)).toBe(false)
    expect(isExpiring(null)).toBe(false)
  })
})

describe('looksSwapped', () => {
  it('spots a longitude typed as latitude', () => {
    expect(looksSwapped('102.64', '17.96')).toBe(true)
    expect(looksSwapped('17.96', '102.64')).toBe(false)
    expect(looksSwapped('', '17.96')).toBe(false)
    expect(looksSwapped('abc', '17')).toBe(false)
  })
})

describe('completeness', () => {
  it('counts only the required sections', () => {
    const s = {
      basic: true,
      location: true,
      contact: false,
      legal: false,
      payment: false,
      notify: true,
      documents: true,
    }
    expect(completeness(s)).toBe(40)
  })
})

describe('upcomingDues', () => {
  const o = (code: string, status: string, due: string, balance = '100') =>
    ({ code, status, due_date: due, balance }) as ObligationListItem
  it('keeps open ones with a balance, earliest first', () => {
    const list = [
      o('A', 'CLOSED', '2026-01-01'),
      o('B', 'COLLECTING', '2027-02-01'),
      o('C', 'NOTIFIED', '2026-12-20'),
      o('D', 'NOTIFIED', '2026-12-01', '0'),
      o('E', 'DRAFT', '2026-11-01'),
    ]
    expect(upcomingDues(list).map((x) => x.code)).toEqual(['C', 'B'])
  })
})

describe('mapPoints', () => {
  it('keeps rows with a valid pin', () => {
    const p = (id: string, latitude: string | null, longitude: string | null) =>
      ({ id, latitude, longitude }) as ProjectListItem
    const pts = mapPoints([
      p('1', '17.9', '102.6'),
      p('2', null, '1'),
      p('3', '120', '1'),
    ])
    expect(pts.map((x) => x.item.id)).toEqual(['1'])
    expect(pts[0]).toMatchObject({ lat: 17.9, lng: 102.6 })
  })
})
