import type {
  ContentLang,
  TranslationsItem,
  TranslationsPayload,
} from './types'

/**
 * Pure helpers over a `TranslationsItem` + its in-progress `TranslationsPayload` draft.
 *
 * Deliberately typed on `fields: readonly string[]` (bare column names), not the UI's
 * `TranslatableFieldSpec[]` (which also carries a label, `multiline`, `maxLength`) — this file
 * is the data layer and has no business knowing how a field is rendered. Both the One-language
 * and All-languages layouts call the same functions here, so the two modes cannot disagree
 * about what "done" or "empty" means.
 */

/**
 * The value a field should show for `locale`: the pending draft edit if there is one, else the
 * last-saved value.
 *
 * `null` in the draft is a real value (a pending clear that will delete the row on save), so
 * `??` would wrongly fall through it to the saved value — hence the `in` check.
 */
export function valueFor(
  item: TranslationsItem,
  draft: TranslationsPayload,
  locale: ContentLang,
  field: string
): string {
  const pending = draft[locale]
  if (pending && field in pending) return pending[field] ?? ''
  return item.fields[field]?.[locale] ?? ''
}

/** Returns a new draft with one field of one locale set to `next`. */
export function setDraftValue(
  draft: TranslationsPayload,
  locale: ContentLang,
  field: string,
  next: string
): TranslationsPayload {
  return {
    ...draft,
    [locale]: { ...(draft[locale] ?? {}), [field]: next },
  }
}

/** True when every one of `fields`' base-locale value is empty — copy-from-base has nothing to give. */
export function baseIsEmpty(
  item: TranslationsItem,
  fields: readonly string[]
): boolean {
  return fields.every((f) => !(item.fields[f]?.[item.base_locale] ?? '').trim())
}

/**
 * Fills only the fields of `locale` that are currently empty, from the live base value.
 *
 * Never overwrites a field the vendor already typed into — there is no undo on this action,
 * and a full overwrite on a mis-click would destroy translated text.
 */
export function copyFromBase(
  item: TranslationsItem,
  draft: TranslationsPayload,
  locale: ContentLang,
  fields: readonly string[]
): TranslationsPayload {
  let next = draft
  for (const field of fields) {
    if (valueFor(item, draft, locale, field).trim() !== '') continue
    const baseValue = item.fields[field]?.[item.base_locale] ?? ''
    if (!baseValue.trim()) continue
    next = setDraftValue(next, locale, field, baseValue)
  }
  return next
}

/**
 * Non-base locales with at least one of `fields` still empty.
 *
 * Recomputed from the draft (not just the last-fetched item) so a locale's "missing" marker
 * clears the moment the user finishes typing, not only after the next save.
 */
export function incompleteLocales(
  item: TranslationsItem,
  draft: TranslationsPayload,
  fields: readonly string[]
): ContentLang[] {
  return item.locales.filter(
    (l) =>
      l !== item.base_locale &&
      fields.some((f) => valueFor(item, draft, l, f).trim() === '')
  )
}

/** `{ done, total }` non-base locales — the card's "2 of 5 translated" progress badge. */
export function translatedCount(
  item: TranslationsItem,
  draft: TranslationsPayload,
  fields: readonly string[]
): { done: number; total: number } {
  const total = Math.max(0, item.locales.length - 1)
  const incomplete = incompleteLocales(item, draft, fields).length
  return { done: Math.max(0, total - incomplete), total }
}

/**
 * True when the draft (or a payload just returned by `sanitizeTranslationsPayload`) carries
 * nothing worth sending — every locale key present maps to zero field entries.
 */
export function draftIsEmpty(payload: TranslationsPayload): boolean {
  return Object.values(payload).every(
    (fields) => !fields || Object.keys(fields).length === 0
  )
}

/**
 * True when at least one pending edit actually differs from the last-saved value.
 *
 * Presence in the draft is NOT enough — typing into a field and then deleting it back to
 * empty leaves a draft entry (`{ [locale]: { [field]: '' } }`) that is a no-op against a
 * saved value that was already empty (`null`, read as `''` by `valueFor`). Comparing through
 * the same empty-string normalisation `valueFor` uses is what makes "type then delete" clean
 * again — driving a Save button and a leave-guard confirm off `Object.keys(draft).length`
 * alone fires both after a genuinely unchanged edit, and just as wrongly stays quiet after
 * `useUpdateTranslationsMutation` succeeds and the caller forgets to clear the draft.
 */
export function draftIsDirty(
  item: TranslationsItem,
  draft: TranslationsPayload,
  fields: readonly string[]
): boolean {
  for (const [locale, values] of Object.entries(draft)) {
    if (!values) continue
    for (const field of fields) {
      if (!(field in values)) continue
      const pending = values[field] ?? ''
      const saved = item.fields[field]?.[locale] ?? ''
      if (pending !== saved) return true
    }
  }
  return false
}

export type LocaleStatus = 'complete' | 'partial' | 'empty'

/** How much of `locale` is filled in, recomputed from the draft same as `incompleteLocales`. */
export function localeStatus(
  item: TranslationsItem,
  draft: TranslationsPayload,
  locale: ContentLang,
  fields: readonly string[]
): LocaleStatus {
  const filled = fields.filter(
    (f) => valueFor(item, draft, locale, f).trim() !== ''
  ).length
  if (filled === 0) return 'empty'
  if (filled === fields.length) return 'complete'
  return 'partial'
}
