import { describe, expect, it } from 'vitest'
import {
  baseIsEmpty,
  copyFromBase,
  draftIsEmpty,
  incompleteLocales,
  setDraftValue,
  translatedCount,
  valueFor,
} from '../draft-ops'
import type { TranslationsItem, TranslationsPayload } from '../types'

const FIELDS = ['name', 'description']

function makeItem(overrides?: Partial<TranslationsItem>): TranslationsItem {
  return {
    entity_type: 'category',
    entity_id: '1',
    base_locale: 'lo',
    locales: ['lo', 'en', 'th'],
    fields: {
      name: { lo: 'ກາເຟ', en: null, th: null },
      description: { lo: null, en: null, th: null },
    },
    incomplete_locales: ['en', 'th'],
    ...overrides,
  }
}

describe('valueFor', () => {
  it('returns the saved value when there is no draft entry', () => {
    const item = makeItem()
    expect(valueFor(item, {}, 'lo', 'name')).toBe('ກາເຟ')
    expect(valueFor(item, {}, 'en', 'name')).toBe('')
  })

  it('prefers a pending draft edit over the saved value', () => {
    const item = makeItem()
    const draft: TranslationsPayload = { en: { name: 'Coffee' } }
    expect(valueFor(item, draft, 'en', 'name')).toBe('Coffee')
  })

  it('treats a pending null as a real (empty) value, not a fallthrough', () => {
    const item = makeItem({
      fields: {
        name: { lo: 'ກາເຟ', en: 'Coffee', th: null },
        description: { lo: null, en: null, th: null },
      },
    })
    const draft: TranslationsPayload = { en: { name: null } }
    // Saved value is 'Coffee', but the draft has explicitly cleared it — must read as empty.
    expect(valueFor(item, draft, 'en', 'name')).toBe('')
  })
})

describe('setDraftValue', () => {
  it('sets one field without disturbing other locales or fields', () => {
    const draft: TranslationsPayload = { en: { name: 'Coffee' } }
    const next = setDraftValue(draft, 'en', 'description', 'Hot drink')
    expect(next).toEqual({ en: { name: 'Coffee', description: 'Hot drink' } })
    expect(draft).toEqual({ en: { name: 'Coffee' } }) // original untouched
  })
})

describe('baseIsEmpty', () => {
  it('is true only when every field is empty at the base locale', () => {
    expect(baseIsEmpty(makeItem(), FIELDS)).toBe(false) // name has a base value
    const empty = makeItem({
      fields: {
        name: { lo: null, en: null, th: null },
        description: { lo: '', en: null, th: null },
      },
    })
    expect(baseIsEmpty(empty, FIELDS)).toBe(true)
  })
})

describe('copyFromBase', () => {
  it('fills only empty fields from the live base value', () => {
    const item = makeItem({
      fields: {
        name: { lo: 'ກາເຟ', en: 'Coffee', th: null },
        description: { lo: 'ຫອມ', en: null, th: null },
      },
    })
    const next = copyFromBase(item, {}, 'en', FIELDS)
    // name already has an en value -> untouched; description was empty -> filled from base
    expect(next.en?.name).toBeUndefined()
    expect(next.en?.description).toBe('ຫອມ')
  })

  it('never overwrites text already typed into the draft', () => {
    const item = makeItem({
      fields: {
        name: { lo: 'ກາເຟ', en: null, th: null },
        description: { lo: null, en: null, th: null },
      },
    })
    const draft: TranslationsPayload = { en: { name: 'My own translation' } }
    const next = copyFromBase(item, draft, 'en', FIELDS)
    expect(next.en?.name).toBe('My own translation')
  })

  it('is a no-op when the base value is empty', () => {
    const item = makeItem({
      fields: {
        name: { lo: null, en: null, th: null },
        description: { lo: null, en: null, th: null },
      },
    })
    expect(copyFromBase(item, {}, 'en', FIELDS)).toEqual({})
  })
})

describe('incompleteLocales', () => {
  it('excludes the base locale and lists locales missing any field', () => {
    const item = makeItem()
    expect(incompleteLocales(item, {}, FIELDS)).toEqual(['en', 'th'])
  })

  it('clears live from the draft, before any save', () => {
    const item = makeItem()
    const draft: TranslationsPayload = {
      en: { name: 'Coffee', description: 'Hot drink' },
    }
    expect(incompleteLocales(item, draft, FIELDS)).toEqual(['th'])
  })
})

describe('translatedCount', () => {
  it('counts non-base locales as done once every field is filled', () => {
    const item = makeItem()
    expect(translatedCount(item, {}, FIELDS)).toEqual({ done: 0, total: 2 })
    const draft: TranslationsPayload = {
      en: { name: 'Coffee', description: 'Hot drink' },
    }
    expect(translatedCount(item, draft, FIELDS)).toEqual({ done: 1, total: 2 })
  })
})

describe('draftIsEmpty', () => {
  it('is true for an empty object and for locales with no field entries', () => {
    expect(draftIsEmpty({})).toBe(true)
    expect(draftIsEmpty({ en: {} })).toBe(true)
  })

  it('is false once a field has a value', () => {
    expect(draftIsEmpty({ en: { name: 'Coffee' } })).toBe(false)
  })
})
