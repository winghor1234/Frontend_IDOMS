import { describe, expect, it } from 'vitest'
import {
  displayName,
  missingFields,
  previewFull,
  usageParts,
} from './geo.rules'

describe('geo rules', () => {
  it('shows the Lao and English names together', () => {
    expect(displayName('ຈຳປາສັກ', 'Champasak')).toBe('ຈຳປາສັກ - Champasak')
    expect(displayName('ຈຳປາສັກ', null)).toBe('ຈຳປາສັກ')
  })

  it('builds the full address from the parent', () => {
    expect(previewFull('ປາກເຊ', 'ຈຳປາສັກ')).toBe('ປາກເຊ, ຈຳປາສັກ')
    expect(previewFull('ຈຳປາສັກ')).toBe('ຈຳປາສັກ')
  })

  it('needs a parent below province, and every name and the code', () => {
    const f = {
      level: 'DISTRICT' as const,
      parent_id: '',
      name_lo: ' ',
      name_en: 'X',
      code: '',
    }
    expect(missingFields(f)).toEqual(['parent_id', 'name_lo', 'code'])
    expect(
      missingFields({ ...f, level: 'PROVINCE', name_lo: 'ກ', code: 'P1' })
    ).toEqual([])
  })

  it('lists only the non-zero usage', () => {
    expect(
      usageParts({ projects: 2, companies: 0, branches: 0, children: 5 })
    ).toEqual([
      { key: 'projects', n: 2 },
      { key: 'children', n: 5 },
    ])
  })
})
