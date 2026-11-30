import { describe, expect, it } from 'vitest'

import { en as importChromeEn } from '@/shared/i18n/import/en'
import { lo as importChromeLo } from '@/shared/i18n/import/lo'

import { IMPORT_ISSUE_CODES } from '../import-errors'

/**
 * Every import problem must be translatable, in every locale.
 *
 * The menus import throws hardcoded English straight into a toast, so a Lao operator hits an
 * English wall at the moment they most need help. The products import raises CODES instead — and
 * this test is what keeps that true: add a code without adding its copy, and this fails.
 *
 * Key PARITY across the locales is already enforced at compile time (each bundle is typed as
 * `ImportChromeI18nBundle`). What that cannot catch is a key that exists but was left as the
 * English string, so this also checks the translations actually differ.
 */

const BUNDLES = {
  en: importChromeEn,
  lo: importChromeLo,
} as const

describe('import error codes', () => {
  it.each(IMPORT_ISSUE_CODES)('“%s” has copy in every locale', (code) => {
    for (const [locale, bundle] of Object.entries(BUNDLES)) {
      const message = (bundle.import.errors as Record<string, string>)[code]
      expect(message, `${locale} is missing import.errors.${code}`).toBeTruthy()
      expect(
        message.trim().length,
        `${locale}:${code} is blank`
      ).toBeGreaterThan(0)
    }
  })

  it.each(IMPORT_ISSUE_CODES)(
    '“%s” is actually translated, not copied from English',
    (code) => {
      const english = (importChromeEn.import.errors as Record<string, string>)[
        code
      ]
      for (const [locale, bundle] of Object.entries(BUNDLES)) {
        if (locale === 'en') continue
        const message = (bundle.import.errors as Record<string, string>)[code]
        expect(
          message,
          `${locale}:${code} is still the English string`
        ).not.toBe(english)
      }
    }
  )

  it('keeps every {{param}} the English string uses', () => {
    // A dropped placeholder is worse than an untranslated string: the message silently loses the
    // filename, row number or value that made it actionable.
    const placeholders = (text: string) =>
      [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort()

    for (const code of IMPORT_ISSUE_CODES) {
      const expected = placeholders(
        (importChromeEn.import.errors as Record<string, string>)[code]!
      )
      for (const [locale, bundle] of Object.entries(BUNDLES)) {
        const actual = placeholders(
          (bundle.import.errors as Record<string, string>)[code]!
        )
        expect(actual, `${locale}:${code} placeholders drifted`).toEqual(
          expected
        )
      }
    }
  })
})
