import { SUPPORTED_LANGS, type SupportedLang } from '@/routes/__root'
import type { TemplateColumn } from '@/shared/import'

/**
 * Per-locale columns for an Excel import/export sheet: `name:en`, `description:lo`.
 *
 * Mirrors `modules/translations/kernel/import-columns.ts` on the backend — same separator, same
 * `field:locale` naming: the header string IS the payload key. This side lists only the locales
 * the portal ships (`SUPPORTED_LANGS`); the backend accepts a column for any content language,
 * so a shorter template loses nothing.
 *
 * WHY EVERY LOCALE, INCLUDING THE TENANT'S BASE. The sheet is a static template: it is
 * downloaded, mailed around, edited offline and re-uploaded, and the export registry builds
 * its columns at module load. It cannot be generated per organization, so it cannot omit "the
 * base one" — which locale that is differs per tenant. The server ignores the column matching
 * the org's base language, because the plain `name` column is the authority for the base
 * value. Ignoring rather than rejecting is what lets a vendor export their content and
 * re-upload it unchanged.
 *
 * WHY THESE AND NOT THE ORG'S OWN LANGUAGES, NOW THAT THOSE ARE PER-TENANT. Every link in
 * this chain is a module-level const — `CATEGORY_TEMPLATE_SPEC`, then `CATEGORIES_EXPORT` and
 * `CATEGORIES_SHEET` which snapshot its `columns` into their own — so the whole pipeline is
 * evaluated at import time, before `/me` has answered. Reading the org's languages here would
 * silently produce the wrong header set rather than a per-tenant one. Making it dynamic means
 * turning those registries into functions across three modules, which is a refactor this
 * feature does not need:
 *
 * - A column for a language the org does NOT publish in is harmless. A blank cell is skipped
 *   entirely (`collectTranslationCells`), so it only matters if an operator types into it, and
 *   then the server names the language and says to add it in Settings > Language.
 * - A language the org DID add still imports. The backend's three stripping layers accept
 *   every content language, so an operator who adds a `name:ja` column to the sheet by hand
 *   gets it saved. It just is not pre-created for them in the downloaded file.
 *
 * That is the one rough edge, and it is a missing convenience rather than lost data.
 */
export const TRANSLATION_COLUMN_SEP = ':'

/** English names, because the note they appear in is English prose. */
const LOCALE_LABEL: Record<SupportedLang, string> = {
  en: 'English',
  lo: 'Lao',
}

export function translationColumn(
  field: string,
  locale: SupportedLang
): string {
  return `${field}${TRANSLATION_COLUMN_SEP}${locale}`
}

export interface TranslatableColumnSpec {
  /** The base column this translates — must match the backend registry (`name`, `description`). */
  field: string
  /** How the field is described in the note, e.g. "name". */
  label: string
}

/**
 * Template columns for every (field, locale) pair, in `SUPPORTED_LANGS` order.
 *
 * Appended AFTER a sheet's own columns so an existing spreadsheet — which has none of these —
 * still lines up header-for-header, and so the familiar columns stay leftmost on open.
 */
export function translationColumns(
  fields: readonly TranslatableColumnSpec[]
): TemplateColumn[] {
  return fields.flatMap((spec) =>
    SUPPORTED_LANGS.map((locale) => ({
      key: translationColumn(spec.field, locale),
      header: translationColumn(spec.field, locale),
      note: `Optional ${LOCALE_LABEL[locale]} ${spec.label}. Leave blank to show the base language instead. The column for your organization's own base language is ignored on import — the plain "${spec.field}" column is that value.`,
    }))
  )
}

/**
 * The instruction line every translatable sheet carries, so the rule is stated in the file.
 *
 * It no longer enumerates `:en / :lo / :th / :zh / :vi`. That sentence became wrong the moment
 * an organization could publish in a language outside those five — it would have told an owner
 * who had just added Japanese that their `name:ja` column was not a translation column, which
 * is the opposite of the truth.
 */
export const TRANSLATION_INSTRUCTION =
  'A column ending in a language code — name:en, description:th — holds a translation. A blank one is left alone; it never clears an existing translation. The column matching your base language is ignored, so edit that value in the plain column instead. If your organization publishes in a language with no column here, add one yourself using the same field:code naming and it will be imported.'

/** Every `field:locale` header, for a parser's header map. */
export function translationColumnKeys(
  fields: readonly TranslatableColumnSpec[]
): string[] {
  return fields.flatMap((spec) =>
    SUPPORTED_LANGS.map((locale) => translationColumn(spec.field, locale))
  )
}

/**
 * Flatten an item's `?include=translations` map into the sheet's `field:locale` cells.
 *
 * A locale with no stored value exports blank, which the importer reads as "say nothing about
 * this locale" — so exporting and re-importing an untouched file is a no-op rather than a mass
 * delete. That symmetry is the whole reason blank means "leave alone" on the way in.
 */
export function translationCell(
  translations: Record<string, Record<string, string>> | undefined,
  fields: readonly string[]
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const field of fields) {
    for (const locale of SUPPORTED_LANGS) {
      out[translationColumn(field, locale)] =
        translations?.[field]?.[locale] ?? ''
    }
  }
  return out
}
