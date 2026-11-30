import type { OrgLanguage } from '@/core/types/auth'

/**
 * The backend's `TRANSLATABLE` registry keys (`src/modules/translations/kernel/registry.ts`).
 * These are the models' TABLE names, not the frontend's module names, because the value is
 * persisted in `entity_translation.entity_type`.
 *
 * Empty in this starter, like the backend registry: no entity is translatable until one is
 * registered there. When you register one, list it here — and declare the array `as const` and
 * narrow {@link TranslatableEntity} to `(typeof TRANSLATABLE_ENTITIES)[number]` so a typo is a
 * compile error instead of a 422.
 */
export const TRANSLATABLE_ENTITIES: readonly string[] = []

export type TranslatableEntity = string

/**
 * A content language code — `lo`, `en`, `ja`, `zh-Hant`.
 *
 * Deliberately `string`, not `SupportedLang`. That union is the set of languages this APP
 * ships an interface for; the languages a TENANT publishes content in are per-organization,
 * live in the database, and can include one we have no chrome for at all. Typing content
 * locales as the UI union is what used to make the two sets look interchangeable.
 */
export type ContentLang = string

/** One field's value in every locale. `null` = untranslated, falls back to the base. */
export type FieldLocaleValues = Record<ContentLang, string | null>

export interface TranslationsItem {
  entity_type: string
  entity_id: string
  /** The language the record's own fields are written in. */
  base_locale: ContentLang
  locales: ContentLang[]
  /**
   * The same languages as `locales`, with the catalog facts needed to render them: the
   * endonym for a tab label, and `has_ui_bundle`/`ui_fallback_code` to explain a screen whose
   * content and chrome are in different languages.
   *
   * Optional so a response from a backend deployed before this field still parses; readers
   * fall back to labelling a tab with its bare code.
   */
  languages?: OrgLanguage[]
  /** `field -> locale -> value`. The base slot carries the record's own column value. */
  fields: Record<string, FieldLocaleValues>
  /** Locales with at least one field still empty — drives the tab dots. */
  incomplete_locales: ContentLang[]
}

/** `{ th: { name: 'กาแฟ', description: null } }` — omitted leaves alone, null clears. */
export type TranslationsPayload = Partial<
  Record<ContentLang, Record<string, string | null>>
>
