import { describe, expect, it } from 'vitest'

import { cell, gradeServer, snapshot } from '../staleness'

/**
 * This is what makes a rejected row fixable, and its defaults all point the same way: when in doubt,
 * keep the row blocked. Getting one of them backwards would either strand an operator on a row they
 * have already fixed, or wave through a row the server is about to refuse.
 */

const rowSnapshot = (branch: string, name = 'drinks') =>
  snapshot(name, { name: cell(name), branches: cell(branch) })

const rejection = (field?: string) => ({ status: 'ERROR', field })

describe('cell', () => {
  it('trims and lowercases, so casing and stray spaces are not edits', () => {
    expect(cell('  Main Branch ')).toBe('main branch')
    expect(cell(null)).toBe('')
    expect(cell(undefined)).toBe('')
    expect(cell(0)).toBe('0')
    expect(cell(false)).toBe('false')
  })
})

describe('snapshot', () => {
  it('appends the __resolution catch-all, for a rejection that named no column', () => {
    const snap = snapshot('k', { a: '1', b: '2' })

    expect(snap.fields.__resolution).toBe('1|2')
  })
})

describe('gradeServer', () => {
  it('blocks a row the server rejected and nobody has touched', () => {
    const current = rowSnapshot('nowhere')

    expect(gradeServer(rejection('branches'), current, current)).toEqual({
      stale: false,
      fixed: false,
      blocks: true,
    })
  })

  it('unblocks once the named cell changes — the whole point of this file', () => {
    const before = rowSnapshot('nowhere')
    const after = rowSnapshot('vientiane')

    expect(gradeServer(rejection('branches'), before, after)).toMatchObject({
      fixed: true,
      blocks: false,
    })
  })

  it('keeps blocking when a DIFFERENT cell changed', () => {
    const before = snapshot('drinks', { name: 'drinks', branches: 'nowhere' })
    const after = snapshot('drinks', {
      name: 'drinks',
      icon: '☕',
      branches: 'nowhere',
    })

    expect(gradeServer(rejection('branches'), before, after).blocks).toBe(true)
  })

  it('falls back to __resolution when the rejection named no column', () => {
    const before = rowSnapshot('nowhere')
    const after = rowSnapshot('vientiane')

    expect(gradeServer(rejection(), before, after).fixed).toBe(true)
    expect(gradeServer(rejection(), before, before).blocks).toBe(true)
  })

  it('reduces an indexed field to its column, which is what the snapshot tracks', () => {
    const before = snapshot('k', { variants: 'large=1' })
    const after = snapshot('k', { variants: 'large=2' })

    expect(gradeServer(rejection('variants.2'), before, after).fixed).toBe(true)
  })

  /**
   * Defaulting a missing snapshot to `''` would make every row look edited and would stop blocking
   * rows the server really rejected. `?? current` reads it as "unchanged" instead.
   */
  it('treats a MISSING snapshot as not stale and not fixed, so the rejection stands', () => {
    const current = rowSnapshot('nowhere')

    expect(gradeServer(rejection('branches'), undefined, current)).toEqual({
      stale: false,
      fixed: false,
      blocks: true,
    })
  })

  it('treats an UNRECOGNISED column as unchanged, so the rejection stands', () => {
    const before = rowSnapshot('nowhere')
    const after = rowSnapshot('vientiane')

    expect(
      gradeServer(rejection('a_column_nobody_snapshots'), before, after)
    ).toMatchObject({
      fixed: false,
      blocks: true,
    })
  })

  it('marks a row stale once its MATCH key is edited, and never blocks on it', () => {
    const before = rowSnapshot('vientiane', 'drinks')
    const after = rowSnapshot('vientiane', 'hot drinks')

    expect(gradeServer(rejection('branches'), before, after)).toMatchObject({
      stale: true,
      blocks: false,
    })
  })

  it('grades nothing when there is no server row for this index', () => {
    const current = rowSnapshot('nowhere')

    expect(gradeServer(undefined, current, current)).toEqual({
      stale: false,
      fixed: false,
      blocks: false,
    })
  })

  it('never blocks on a non-ERROR verdict, however it changed', () => {
    const before = rowSnapshot('vientiane')
    const after = rowSnapshot('luang prabang')

    expect(gradeServer({ status: 'UPDATE' }, before, after).blocks).toBe(false)
  })
})
