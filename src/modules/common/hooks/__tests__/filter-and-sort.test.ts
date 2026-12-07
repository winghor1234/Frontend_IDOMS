import { describe, expect, it } from 'vitest'
import { filterAndSort } from '../use-list-controls'

const rows = [
  { name: 'ບໍລິສັດ ຂ', amount: 300, day: '2026-03-01' },
  { name: 'Alpha Mining', amount: 50, day: '2026-01-15' },
  { name: 'ບໍລິສັດ ກ', amount: 1000, day: '2026-02-10' },
]
const text = (r: (typeof rows)[number]) => r.name
const value = {
  amount: (r: (typeof rows)[number]) => r.amount,
  day: (r: (typeof rows)[number]) => r.day,
  name: (r: (typeof rows)[number]) => r.name,
}

describe('filterAndSort', () => {
  it('sorts numbers as numbers, not as text', () => {
    const out = filterAndSort(
      rows,
      { sort: 'amount', order: 'asc' },
      text,
      value
    )
    expect(out.map((r) => r.amount)).toEqual([50, 300, 1000])
  })

  it('reverses for desc', () => {
    const out = filterAndSort(rows, { sort: 'day', order: 'desc' }, text, value)
    expect(out.map((r) => r.day)).toEqual([
      '2026-03-01',
      '2026-02-10',
      '2026-01-15',
    ])
  })

  it('keeps only matches, ignoring case, in Lao and Latin', () => {
    const lao = filterAndSort(
      rows,
      { q: 'ບໍລິສັດ', sort: 'name', order: 'asc' },
      text,
      value
    )
    expect(lao.map((r) => r.name)).toEqual(['ບໍລິສັດ ກ', 'ບໍລິສັດ ຂ'])
    const latin = filterAndSort(
      rows,
      { q: 'alpha', sort: 'name', order: 'asc' },
      text,
      value
    )
    expect(latin).toHaveLength(1)
  })

  it('never changes the input array', () => {
    const before = rows.map((r) => r.name)
    filterAndSort(rows, { sort: 'amount', order: 'desc' }, text, value)
    expect(rows.map((r) => r.name)).toEqual(before)
  })
})
