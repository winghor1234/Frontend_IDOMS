import { describe, expect, it } from 'vitest'
import {
  branchPayload,
  branchProblems,
  changedIn,
  coordsOk,
  EMPTY_DRAFT,
  initialOf,
  normalizeCode,
  SECTIONS,
  sortByName,
} from '../branches.rules'
import type { Branch } from '../types'
import { parseBranchListSearch } from '../types'

const place = {
  province_id: '1',
  district_id: '2',
  village_id: null,
  province: 'ນະຄອນຫຼວງວຽງຈັນ',
  district: 'ຈັນທະບູລີ',
  village: 'ຫັດສະດີ',
}
const ok = { ...EMPTY_DRAFT, name: 'ສາຂາທົດສອບ', code: 'BR-TST', place }

describe('branchProblems', () => {
  it('accepts a complete draft', () => {
    expect(branchProblems(ok, false)).toEqual([])
  })
  it('lists missing fields in form order', () => {
    expect(branchProblems(EMPTY_DRAFT, false)).toEqual([
      'name',
      'code',
      'province',
      'district',
      'village',
    ])
  })
  it('flags a taken code, a bad email and half a pin', () => {
    expect(branchProblems({ ...ok, email: 'x@', lat: '17.9' }, true)).toEqual([
      'dupCode',
      'email',
      'coords',
    ])
  })
})

describe('coordsOk', () => {
  it('needs both numbers in range, or neither', () => {
    expect(coordsOk({ lat: '', lng: '' })).toBe(true)
    expect(coordsOk({ lat: '17.96', lng: '102.64' })).toBe(true)
    expect(coordsOk({ lat: '95', lng: '102' })).toBe(false)
    expect(coordsOk({ lat: 'abc', lng: '102' })).toBe(false)
  })
})

describe('branchPayload', () => {
  it('sends a typed village only when none is picked, and numbers for the pin', () => {
    const body = branchPayload({
      ...ok,
      code: 'br tst',
      lat: '17.5',
      lng: '102',
    })
    expect(body).toMatchObject({
      code: 'BRTST',
      village_id: null,
      village: 'ຫັດສະດີ',
      latitude: 17.5,
      longitude: 102,
      email: null,
    })
    expect(body).not.toHaveProperty('is_active')
  })
  it('adds the switches on edit, and is_main only when turned on', () => {
    expect(branchPayload(ok, ok)).not.toHaveProperty('is_main')
    expect(branchPayload({ ...ok, is_main: true }, ok)).toMatchObject({
      is_main: true,
      is_active: true,
    })
  })
})

describe('helpers', () => {
  it('counts changed fields per section', () => {
    expect(
      changedIn(ok, { ...ok, name: ' ສາຂາທົດສອບ ' }, SECTIONS.basic.fields)
    ).toBe(0)
    expect(
      changedIn(
        ok,
        { ...ok, place: { ...place, village: 'x' } },
        SECTIONS.contact.fields
      )
    ).toBe(1)
  })
  it('normalizes codes and initials', () => {
    expect(normalizeCode('br-odx 1')).toBe('BR-ODX1')
    expect(initialOf('ສາຂາຫຼວງພະບາງ')).toBe('ຫ')
    expect(initialOf('')).toBe('ສ')
  })
  it('sorts by name both ways', () => {
    const b = (name: string) => ({ name }) as Branch
    const rows = [b('ຂ'), b('ກ')]
    expect(sortByName(rows, false).map((r) => r.name)).toEqual(['ກ', 'ຂ'])
    expect(sortByName(rows, true).map((r) => r.name)).toEqual(['ຂ', 'ກ'])
  })
  it('parses the list search', () => {
    expect(
      parseBranchListSearch({ tab: 'active', q: ' ', desc: 'true' })
    ).toEqual({
      tab: undefined,
      q: undefined,
      desc: true,
    })
    expect(parseBranchListSearch({ tab: 'all' }).tab).toBe('all')
  })
})
