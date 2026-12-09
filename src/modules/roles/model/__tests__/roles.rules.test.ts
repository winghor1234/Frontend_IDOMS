import { describe, expect, it } from 'vitest'
import {
  allCodes,
  areasReached,
  buildMatrix,
  changeCount,
  columnPairs,
  deleteBlock,
  formProblems,
  inTab,
  isNameTaken,
  type MatrixRow,
  presetCodes,
  roleWarnings,
  rowPairs,
  setCell,
  toggleMany,
} from '../roles.rules'
import type { Role } from '../types'

const CATALOG = [
  'projects.read',
  'projects.manage',
  'obligations.read',
  'obligations.manage',
  'obligations.approve',
  'platform.roles.manage',
  'platform.organization.delete',
  'platform.notifications.read',
  'brand.new.code',
]

const role = (over: Partial<Role> = {}): Role => ({
  id: '1',
  organization_id: '1',
  name: 'Custom',
  description: null,
  is_system: false,
  is_active: true,
  member_count: 0,
  permission_codes: [],
  created_at: '2026-01-01T00:00:00Z',
  ...over,
})

const obligations: MatrixRow = {
  key: 'obligations',
  cells: {
    view: 'obligations.read',
    manage: 'obligations.manage',
    approve: 'obligations.approve',
  },
}

describe('buildMatrix', () => {
  const m = buildMatrix(CATALOG)

  it('keeps only offered codes and never the danger zone', () => {
    expect(allCodes(m)).not.toContain('platform.organization.delete')
    expect(allCodes(m)).toContain('projects.manage')
    expect(m.find((a) => a.key === 'business')?.rows[0]?.cells).toEqual({
      view: 'projects.read',
      manage: 'projects.manage',
    })
  })

  it('puts an unmapped code in "other" instead of hiding it', () => {
    const other = m.find((a) => a.key === 'other')
    expect(other?.rows).toEqual([
      {
        key: 'brand.new.code',
        code: 'brand.new.code',
        cells: { manage: 'brand.new.code' },
      },
    ])
  })

  it('drops areas with nothing offered', () => {
    expect(m.map((a) => a.key)).not.toContain('finance')
  })

  it('counts the areas a role reaches', () => {
    expect(
      areasReached(m, new Set(['projects.read', 'obligations.read']))
    ).toBe(2)
  })
})

describe('setCell', () => {
  it('turns view on with any other action', () => {
    const next = setCell(new Set(), obligations, 'approve', true)
    expect([...next].sort()).toEqual([
      'obligations.approve',
      'obligations.read',
    ])
  })

  it('clears the row when view goes off', () => {
    const all = new Set(['obligations.read', 'obligations.manage', 'x'])
    expect([...setCell(all, obligations, 'view', false)]).toEqual(['x'])
  })

  it('removes just one action otherwise', () => {
    const all = new Set(['obligations.read', 'obligations.manage'])
    expect([...setCell(all, obligations, 'manage', false)]).toEqual([
      'obligations.read',
    ])
  })
})

describe('toggleMany', () => {
  it('turns a row on, then off when it already is', () => {
    const on = toggleMany(new Set(), rowPairs(obligations))
    expect(on.size).toBe(3)
    expect(toggleMany(on, rowPairs(obligations)).size).toBe(0)
  })

  it('toggles a whole column', () => {
    const m = buildMatrix(CATALOG)
    const next = toggleMany(new Set(), columnPairs(m, 'manage'))
    expect(next.has('projects.manage')).toBe(true)
    expect(next.has('projects.read')).toBe(true)
  })
})

describe('presets', () => {
  const m = buildMatrix(CATALOG)
  const tracking = role({
    is_system: true,
    name: 'ຝ່າຍຕິດຕາມພັນທະ',
    permission_codes: ['projects.read', 'obligations.manage', 'gone.code'],
  })

  it('copies a system role, limited to offered codes', () => {
    expect(presetCodes('tracking', m, [tracking])).toEqual([
      'projects.read',
      'obligations.manage',
    ])
    expect(presetCodes('inspection', m, [tracking])).toBeNull()
  })

  it('read only = views outside administration + the personal inbox', () => {
    expect(presetCodes('read', m, [])?.sort()).toEqual([
      'obligations.read',
      'platform.notifications.read',
      'projects.read',
    ])
  })
})

describe('warnings and form', () => {
  it('flags admin power and maker + checker together', () => {
    expect(roleWarnings(new Set(['platform.roles.manage']))).toEqual({
      sensitive: true,
      makerChecker: false,
    })
    expect(
      roleWarnings(new Set(['obligations.manage', 'obligations.approve']))
        .makerChecker
    ).toBe(true)
  })

  it('counts unsaved changes', () => {
    const base = { name: 'A', description: '', codes: new Set(['a', 'b']) }
    expect(
      changeCount(base, {
        name: 'B',
        description: '',
        codes: new Set(['b', 'c']),
      })
    ).toBe(3)
  })

  it('lists what is missing', () => {
    const empty = { name: ' ', description: '', codes: new Set<string>() }
    expect(formProblems(empty, false)).toEqual(['name', 'perms'])
    expect(formProblems({ ...empty, name: 'X' }, true)).toEqual([
      'dup',
      'perms',
    ])
  })

  it('finds a taken name, but not the role being edited', () => {
    const roles = [role({ id: '5', name: 'Auditor' })]
    expect(isNameTaken(roles, ' Auditor ')).toBe(true)
    expect(isNameTaken(roles, 'Auditor', '5')).toBe(false)
  })
})

describe('list rules', () => {
  it('filters by tab', () => {
    expect(inTab(role({ is_system: true }), 'custom')).toBe(false)
    expect(inTab(role({ is_active: false }), 'inactive')).toBe(true)
  })

  it('explains why a role cannot be deleted', () => {
    expect(deleteBlock(role({ is_system: true }))).toBe('system')
    expect(deleteBlock(role({ member_count: 2 }))).toBe('members')
    expect(deleteBlock(role())).toBeNull()
  })
})
