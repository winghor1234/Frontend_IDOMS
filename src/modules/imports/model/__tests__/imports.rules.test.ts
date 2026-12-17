import { describe, expect, it } from 'vitest'

import {
  columnLetter,
  errorLines,
  failReasonOf,
  fileProblem,
  percent,
  screenOf,
  stepAt,
  unmappedRequired,
  usedTwice,
} from '../imports.rules'
import type { ImportRow } from '../types'

const row = (over: Partial<ImportRow>): ImportRow => ({
  id: '1',
  row_no: 2,
  data: {},
  cells: [],
  errors: [],
  fixed: false,
  ignored: false,
  duplicate_of: null,
  match: null,
  action: 'SKIP',
  outcome: null,
  commit_error: null,
  ...over,
})

describe('imports rules', () => {
  it('picks the screen from the job status', () => {
    expect(screenOf({ status: 'UPLOADED' })).toBe('preview')
    expect(screenOf({ status: 'UPLOADED' }, 'map')).toBe('map')
    expect(screenOf({ status: 'UPLOADED' }, 'duplicates')).toBe('preview')
    expect(screenOf({ status: 'VALIDATED' })).toBe('validate')
    expect(screenOf({ status: 'VALIDATED' }, 'duplicates')).toBe('duplicates')
    expect(screenOf({ status: 'IMPORTING' }, 'map')).toBe('progress')
    expect(screenOf({ status: 'IMPORTED' })).toBe('result')
    expect(screenOf({ status: 'CANCELLED' })).toBe('cancelled')
    expect(stepAt('preview')).toBe(2)
    expect(stepAt('progress')).toBe(6)
    expect(stepAt('result')).toBe(7)
  })

  it('names spreadsheet columns', () => {
    expect([0, 25, 26, 51, 52].map(columnLetter)).toEqual([
      'A',
      'Z',
      'AA',
      'AZ',
      'BA',
    ])
  })

  it('checks the mapping', () => {
    const fields = [
      { key: 'tin', required: true },
      { key: 'note', required: false },
    ]
    expect(unmappedRequired(fields, { tin: null, note: 1 })).toEqual(['tin'])
    expect(unmappedRequired(fields, { tin: 0, note: null })).toEqual([])
    expect(usedTwice({ tin: 0, note: 0 })).toBe(true)
    expect(usedTwice({ tin: 0, note: null, x: null })).toBe(false)
  })

  it('lists wrong, skipped and repaired rows', () => {
    const mapping = { tin: 0, name: 1 }
    const wrong = row({
      data: { tin: 'x' },
      cells: ['x', 'A'],
      errors: [{ field: 'tin', code: 'BAD_TIN' }],
    })
    const skipped = row({
      id: '2',
      ignored: true,
      errors: [{ field: 'tin', code: 'REQUIRED' }],
    })
    const repaired = row({
      id: '3',
      data: { tin: '0100', name: 'A' },
      cells: ['01 00', 'A'],
      fixed: true,
    })
    const lines = errorLines([wrong, skipped, repaired], mapping)
    expect(lines.map((l) => [l.row.id, l.field, l.state])).toEqual([
      ['1', 'tin', 'wrong'],
      ['2', 'tin', 'skipped'],
      ['3', 'tin', 'fixed'],
    ])
    expect(lines[2]?.value).toBe('01 00')
  })

  it('explains failed rows', () => {
    expect(failReasonOf(row({ commit_error: 'CHANGED_SINCE_CHECK' }))).toEqual({
      kind: 'changed',
    })
    expect(failReasonOf(row({ commit_error: 'boom' }))).toEqual({
      kind: 'commit',
      message: 'boom',
    })
    expect(failReasonOf(row({ ignored: true })).kind).toBe('errors')
  })

  it('checks the file before sending it', () => {
    expect(fileProblem({ name: 'a.xlsx', size: 10 })).toBeNull()
    expect(fileProblem({ name: 'a.CSV', size: 10 })).toBeNull()
    expect(fileProblem({ name: 'a.xls', size: 10 })).toBe('wrongType')
    expect(fileProblem({ name: 'a.xlsx', size: 11 * 1024 * 1024 })).toBe(
      'tooLarge'
    )
  })

  it('caps the progress percent', () => {
    expect(percent(0, 0)).toBe(0)
    expect(percent(31, 50)).toBe(62)
    expect(percent(60, 50)).toBe(100)
  })
})
