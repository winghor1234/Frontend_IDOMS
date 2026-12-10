import { describe, expect, it } from 'vitest'
import {
  filtersOf,
  isFiltered,
  listParams,
  parseOblListSearch,
  rowActions,
  submittableIds,
} from '../list.rules'

describe('parseOblListSearch', () => {
  it('keeps valid values and drops the rest', () => {
    expect(
      parseOblListSearch({
        stage: 3,
        q: 'ລາວ',
        sector: 'ENERGY',
        type: '4',
        status: 'NOTIFIED',
        from: '2026-01-01',
        to: 'bad',
        page: '2',
        desc: 'true',
      })
    ).toEqual({
      stage: 3,
      q: 'ລາວ',
      province: undefined,
      sector: 'ENERGY',
      type: '4',
      status: 'NOTIFIED',
      from: '2026-01-01',
      to: undefined,
      page: 2,
      desc: true,
    })
    expect(parseOblListSearch({ stage: 9, status: 'X' })).toMatchObject({
      stage: undefined,
      status: undefined,
    })
  })
})

describe('listParams / filtersOf', () => {
  it('maps the URL to API params with paging and sort', () => {
    expect(listParams({ stage: 0, q: ' ab ', type: '4', page: 3 })).toEqual({
      q: 'ab',
      province: undefined,
      sector: undefined,
      obligation_type_id: '4',
      status: undefined,
      due_from: undefined,
      due_to: undefined,
      stage: 0,
      sort: 'due_date',
      order: 'asc',
      limit: 20,
      offset: 40,
    })
    expect(listParams({ desc: true }).order).toBe('desc')
  })
  it('a blank search is no filter; the stage tab is not a filter', () => {
    expect(filtersOf({ q: '  ' }).q).toBeUndefined()
    expect(isFiltered({ stage: 2, page: 2 })).toBe(false)
    expect(isFiltered({ from: '2026-01-01' })).toBe(true)
  })
})

describe('rowActions', () => {
  it('edit for drafts, payment / objection while money is owed', () => {
    expect(rowActions({ status: 'DRAFT', balance: '0' })).toEqual({
      edit: true,
      payment: false,
      objection: false,
    })
    expect(rowActions({ status: 'COLLECTING', balance: '10' })).toEqual({
      edit: false,
      payment: true,
      objection: true,
    })
    expect(rowActions({ status: 'NOTIFIED', balance: '0' }).payment).toBe(false)
  })
})

describe('submittableIds', () => {
  it('keeps only ticked drafts and returned rows', () => {
    const rows = [
      { id: '1', status: 'DRAFT' as const },
      { id: '2', status: 'RETURNED' as const },
      { id: '3', status: 'NOTIFIED' as const },
      { id: '4', status: 'DRAFT' as const },
    ]
    expect(submittableIds(rows, new Set(['1', '2', '3']))).toEqual(['1', '2'])
  })
})
