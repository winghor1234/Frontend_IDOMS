import { describe, expect, it } from 'vitest'
import { sanitizeTranslationsPayload } from '../sanitize-payload'
import type { TranslationsPayload } from '../types'

const OPTS = {
  base: 'lo',
  enabled: ['lo', 'en', 'th'],
  fields: ['name', 'description'],
} as const

describe('sanitizeTranslationsPayload', () => {
  it('drops the base locale key — prevents 422 base_locale_not_writable', () => {
    const payload: TranslationsPayload = {
      lo: { name: 'ກາເຟ' },
      en: { name: 'Coffee' },
    }
    const result = sanitizeTranslationsPayload(payload, {
      ...OPTS,
      mode: 'update',
    })
    expect(result.lo).toBeUndefined()
    expect(result.en).toEqual({ name: 'Coffee' })
  })

  it('drops a locale the org has not enabled — prevents 422 locale_not_enabled', () => {
    const payload: TranslationsPayload = {
      ja: { name: 'コーヒー' },
      en: { name: 'Coffee' },
    }
    const result = sanitizeTranslationsPayload(payload, {
      ...OPTS,
      mode: 'update',
    })
    expect(result.ja).toBeUndefined()
    expect(result.en).toEqual({ name: 'Coffee' })
  })

  it('drops a field the entity does not translate — prevents 422 field_not_translatable', () => {
    const payload: TranslationsPayload = {
      en: { name: 'Coffee', barcode: '123' },
    }
    const result = sanitizeTranslationsPayload(payload, {
      ...OPTS,
      mode: 'update',
    })
    expect(result.en).toEqual({ name: 'Coffee' })
  })

  it('create mode drops empty/null values entirely — nothing to clear on a new row', () => {
    const payload: TranslationsPayload = {
      en: { name: 'Coffee', description: '' },
      th: { name: null },
    }
    const result = sanitizeTranslationsPayload(payload, {
      ...OPTS,
      mode: 'create',
    })
    expect(result.en).toEqual({ name: 'Coffee' })
    expect(result.th).toBeUndefined()
  })

  it('update mode keeps empty/null as an explicit clear', () => {
    const payload: TranslationsPayload = {
      en: { name: 'Coffee', description: '' },
      th: { name: null },
    }
    const result = sanitizeTranslationsPayload(payload, {
      ...OPTS,
      mode: 'update',
    })
    expect(result.en).toEqual({ name: 'Coffee', description: null })
    expect(result.th).toEqual({ name: null })
  })

  it('drops a locale key whose fields all get filtered out, and returns {} for a fully-empty payload', () => {
    const payload: TranslationsPayload = {
      lo: { name: 'ກາເຟ' },
      ja: { name: 'コーヒー' },
    }
    const result = sanitizeTranslationsPayload(payload, {
      ...OPTS,
      mode: 'update',
    })
    expect(result).toEqual({})
  })

  it('trims whitespace-only values to a clear in update mode, and to nothing in create mode', () => {
    const payload: TranslationsPayload = { en: { name: '   ' } }
    expect(
      sanitizeTranslationsPayload(payload, { ...OPTS, mode: 'update' }).en
    ).toEqual({ name: null })
    expect(
      sanitizeTranslationsPayload(payload, { ...OPTS, mode: 'create' }).en
    ).toBeUndefined()
  })
})
