import type { OrgLanguage } from '@/core/types/auth'
import type { ContentLang, FieldLocaleValues, TranslationsItem } from './types'

export interface SynthesizeTranslationsItemArgs {
  entityType: string
  base: ContentLang
  /** The org's enabled content languages, base included — same set the endpoint returns. */
  languages: readonly OrgLanguage[]
  /** This entity's translatable field names. */
  fields: readonly string[]
  /** Live values for `fields` off the parent form (e.g. `useWatch`), keyed by field name. */
  baseValues: Record<string, string | null | undefined>
}

/**
 * Builds a `TranslationsItem` shaped exactly like a `GET /translations/...` response,
 * for a record that does not exist yet.
 *
 * `useTranslationsQuery` is disabled without an id, so create mode has no fetched item to
 * render. Synthesizing one — rather than branching the whole card on "have I got an id" —
 * means create and edit share ONE render path: the greyed base-value placeholder and
 * copy-from-base both work immediately, live, as the vendor types the base name.
 *
 * `entity_id` is `''`: nothing reads it before the record is saved.
 */
export function synthesizeTranslationsItem({
  entityType,
  base,
  languages,
  fields,
  baseValues,
}: SynthesizeTranslationsItemArgs): TranslationsItem {
  const locales = languages.map((l) => l.code)
  const fieldMap: Record<string, FieldLocaleValues> = {}

  for (const field of fields) {
    const values: FieldLocaleValues = {}
    for (const locale of locales) {
      values[locale] = locale === base ? (baseValues[field] ?? null) : null
    }
    fieldMap[field] = values
  }

  return {
    entity_type: entityType,
    entity_id: '',
    base_locale: base,
    locales,
    languages: [...languages],
    fields: fieldMap,
    // Nothing has been translated yet — every non-base locale starts incomplete.
    incomplete_locales: locales.filter((l) => l !== base),
  }
}
