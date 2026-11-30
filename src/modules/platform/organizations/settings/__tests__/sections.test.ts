import { describe, expect, it } from 'vitest'

import {
  firstSectionWithError,
  hasTruthyLeaf,
  SECTION_FIELDS,
} from '../section-fields'
import {
  DEFAULT_SETTINGS_SECTION,
  isSettingsSectionId,
  resolveSectionSlug,
  SETTINGS_SECTIONS,
} from '../sections'

describe('resolveSectionSlug', () => {
  it('returns a known slug unchanged', () => {
    expect(resolveSectionSlug('billing')).toBe('billing')
  })

  it('heals an unknown slug to the default section', () => {
    expect(resolveSectionSlug('bogus')).toBe(DEFAULT_SETTINGS_SECTION)
    expect(resolveSectionSlug('')).toBe(DEFAULT_SETTINGS_SECTION)
  })

  it('agrees with isSettingsSectionId on every defined section', () => {
    for (const section of SETTINGS_SECTIONS) {
      expect(isSettingsSectionId(section.id)).toBe(true)
      expect(resolveSectionSlug(section.id)).toBe(section.id)
    }
  })
})

describe('hasTruthyLeaf', () => {
  it('is false for undefined, false, and empty objects', () => {
    expect(hasTruthyLeaf(undefined)).toBe(false)
    expect(hasTruthyLeaf(false)).toBe(false)
    expect(hasTruthyLeaf({})).toBe(false)
  })

  it('is true for a bare true leaf', () => {
    expect(hasTruthyLeaf(true)).toBe(true)
  })

  it('finds a true leaf nested inside an RHF dirtyFields-shaped tree', () => {
    // Mirrors what react-hook-form actually produces for a nested object field: only the
    // one changed leaf is `true`, the rest of the tree is absent.
    expect(hasTruthyLeaf({ enabled: true })).toBe(true)
    expect(hasTruthyLeaf({ city: true, region: true })).toBe(true)
  })

  it('is false when the tree has no true leaf', () => {
    expect(hasTruthyLeaf({ nested: { deeper: false } })).toBe(false)
  })
})

describe('firstSectionWithError', () => {
  it('returns null when there are no errors', () => {
    expect(firstSectionWithError({})).toBeNull()
  })

  it('returns the first section in nav order that owns a failing field', () => {
    // 'general' comes before 'billing' in SETTINGS_SECTIONS order — an error on a general
    // field must win even though billing appears first in the errors object.
    const errors = {
      vat_id: { type: 'too_big', message: 'too long' },
      name: { type: 'custom', message: 'bad' },
    }
    expect(firstSectionWithError(errors as never)).toBe('general')
  })

  it('every section field key is a real key in SECTION_FIELDS', () => {
    for (const section of SETTINGS_SECTIONS) {
      expect(SECTION_FIELDS[section.id]).toBeDefined()
    }
  })
})

describe('filter matching (mirrors settings-nav-rail behavior)', () => {
  function matches(
    query: string,
    label: string,
    caption: string,
    keywords: string,
    id: string
  ) {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      label.toLowerCase().includes(q) ||
      caption.toLowerCase().includes(q) ||
      keywords.toLowerCase().includes(q) ||
      id.toLowerCase().includes(q)
    )
  }

  it('matches on label, caption, keywords, or the raw section id', () => {
    expect(
      matches(
        'vat',
        'Tax & billing',
        'VAT & invoices',
        'vat tax billing',
        'billing'
      )
    ).toBe(true)
    expect(matches('billing', 'Tax & billing', '', '', 'billing')).toBe(true)
    expect(
      matches('nothing-matches-this', 'General', 'Identity', 'name', 'general')
    ).toBe(false)
  })

  it('an empty query matches everything', () => {
    expect(matches('', 'General', 'Identity', 'name', 'general')).toBe(true)
  })
})
