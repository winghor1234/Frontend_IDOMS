import type { ContentLang, TranslationsPayload } from './types'

export interface SanitizeTranslationsPayloadOptions {
  /** The org's base locale. Always dropped — the base value has its own write path (the
   *  entity's own POST/PATCH), and sending it through here is a guaranteed 422. */
  base: ContentLang
  /** The org's currently enabled content locale codes (`orgLanguageCodes()`). */
  enabled: readonly string[]
  /** This entity's translatable field names (must match the backend registry). */
  fields: readonly string[]
  /**
   * `'create'` drops empty values — nothing exists yet to clear, so an empty string would only
   * ever turn into a pointless delete against a row that was just inserted.
   * `'update'` keeps them as `null` — that IS how a vendor clears a translation so the read
   * falls back to the base value again; dropping it here would make "clear" impossible.
   */
  mode: 'create' | 'update'
}

/**
 * The one place a `TranslationsPayload` is made safe to send — either inlined into the
 * categories create body or PUT to `/translations/:type/:id`. Every rule maps to a
 * specific 422 the backend's `buildTranslationWrites` would otherwise raise; shared by both
 * write paths so they cannot disagree about what is safe.
 */
export function sanitizeTranslationsPayload(
  payload: TranslationsPayload,
  { base, enabled, fields, mode }: SanitizeTranslationsPayloadOptions
): TranslationsPayload {
  const enabledSet = new Set(enabled)
  const result: TranslationsPayload = {}

  for (const [locale, values] of Object.entries(payload)) {
    if (!values) continue
    // Base is written through the entity's own fields, never here (422 `base_locale_not_writable`).
    if (locale === base) continue
    // A locale the org has since disabled in Settings ▸ Language. Reachable from a stale
    // draft, not from anything the current UI offers — dropped rather than surfaced as an
    // error so a leftover value never blocks an otherwise-good save (422 `locale_not_enabled`).
    if (!enabledSet.has(locale)) continue

    const cleanFields: Record<string, string | null> = {}
    for (const [field, raw] of Object.entries(values)) {
      // Not a column this entity translates (422 `field_not_translatable`).
      if (!fields.includes(field)) continue
      if (raw === null || raw.trim() === '') {
        if (mode === 'update') cleanFields[field] = null
        continue
      }
      cleanFields[field] = raw.trim()
    }
    if (Object.keys(cleanFields).length > 0) result[locale] = cleanFields
  }

  return result
}
