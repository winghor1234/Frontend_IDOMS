import { authStore } from '@/core/auth/auth-store'
import type { OrgLanguage } from '@/core/types/auth'
import { SUPPORTED_LANGS, type SupportedLang } from '@/routes/__root'

/**
 * The organization's CONTENT languages, read off the `/me` snapshot already on the auth store.
 *
 * THE single source for every language list in this app. Before this existed the set was
 * hardcoded in six places that agreed by convention rather than by construction — two
 * `LOCALE_LABEL` maps, the import-column builder, two switcher `CHOICES` arrays and the
 * translation tab strip — and they had already drifted (branch options shipped three of five,
 * the settings page's `default_language` shipped four). Now they all read this.
 *
 * TWO SETS, AND THEY ARE NOT THE SAME ONE.
 * - `SUPPORTED_LANGS` is what this APP is translated into: message bundles, fonts, date-fns
 *   locales. Compile-time, identical for every tenant, and nothing here can change it.
 * - These are the languages a TENANT publishes its content in. Per-org, editable in
 *   Settings ▸ Language, and free to include a language we ship no chrome for.
 *
 * A language with `has_ui_bundle: false` is exactly that case: the tenant types Japanese
 * text, and the buttons around them render in `ui_fallback_code`.
 */

/**
 * What an org that predates the feature gets: the five this product shipped with, all enabled,
 * each rendering in itself.
 *
 * Synthesised rather than left empty because empty would render a translation editor with no
 * tabs at all — a blank screen on a `/me` payload that is merely old. `sort_order` follows the
 * order the backend backfilled.
 */
const LEGACY_FALLBACK: readonly OrgLanguage[] = [
  {
    code: 'en',
    native_name: 'English',
    english_name: 'English',
    intl_tag: 'en-US',
    // 🇬🇧 rather than 🇺🇸 — matches the server's catalog, which does not derive this from
    // `en-US` precisely so the two cannot disagree.
    flag: 'GB',
  },
  {
    code: 'lo',
    native_name: 'ລາວ',
    english_name: 'Lao',
    intl_tag: 'lo-LA',
    flag: 'LA',
  },
  {
    code: 'th',
    native_name: 'ไทย',
    english_name: 'Thai',
    intl_tag: 'th-TH',
    flag: 'TH',
  },
  {
    code: 'zh',
    native_name: '中文',
    english_name: 'Chinese (Simplified)',
    intl_tag: 'zh-CN',
    flag: 'CN',
  },
  {
    code: 'vi',
    native_name: 'Tiếng Việt',
    english_name: 'Vietnamese',
    intl_tag: 'vi-VN',
    flag: 'VN',
  },
  {
    code: 'ja',
    native_name: '日本語',
    english_name: 'Japanese',
    intl_tag: 'ja-JP',
    flag: 'JP',
  },
  {
    code: 'ko',
    native_name: '한국어',
    english_name: 'Korean',
    intl_tag: 'ko-KR',
    flag: 'KR',
  },
].map((e, i) => ({
  ...e,
  direction: 'ltr' as const,
  has_ui_bundle: true,
  enabled: true,
  // Every legacy row was offered in the picker, which is what the column's `DEFAULT true`
  // preserved server-side. This mirrors it so an old snapshot behaves as it always did.
  ui_enabled: true,
  ui_fallback_code: e.code,
  sort_order: i,
  flag_code: e.flag,
  flag_url: `/static/flags/${e.flag.toLowerCase()}.svg`,
}))

/** Non-React read, for call sites outside a component (fetchers, template builders). */
export function orgLanguages(): readonly OrgLanguage[] {
  const langs = authStore.getState().organization?.languages
  return langs && langs.length > 0 ? langs : LEGACY_FALLBACK
}

/**
 * The organization's INTERFACE languages — what the UI language switcher renders.
 *
 * A DIFFERENT LIST FROM `orgLanguages()`, and deliberately so. That one is which languages the
 * tenant's own content TEXT exists in; this is which languages the tenant lets people run the
 * CHROME in. Neither contains the other: English interface over Lao-only content appears only
 * here, and Khmer content the app ships no strings for appears only there.
 *
 * Falls back to the content list for a `/me` payload that predates the field — that is exactly
 * what the switcher rendered before the two switches were split apart.
 */
export function uiLanguages(): readonly OrgLanguage[] {
  const langs = authStore.getState().organization?.ui_languages
  if (langs && langs.length > 0) return langs
  return orgLanguages().filter((l) => l.has_ui_bundle)
}

/** Just the codes, in display order. */
export function orgLanguageCodes(): string[] {
  return orgLanguages().map((l) => l.code)
}

/** The entry for a code, or undefined when the org does not publish in it. */
export function orgLanguage(code: string): OrgLanguage | undefined {
  return orgLanguages().find((l) => l.code === code)
}

/**
 * The endonym for a code — the label every tab, option and column header uses.
 *
 * Falls back to the raw code rather than to English: a code with no entry means the org
 * disabled the language after the row was written, and showing `ja` is honest where showing
 * "Japanese" would imply we know more than we do.
 */
export function languageLabel(code: string): string {
  return orgLanguage(code)?.native_name ?? code
}

/**
 * Which UI locale should render the chrome while the user reads content in `code`.
 *
 * For a language this portal ships a bundle for (`SUPPORTED_LANGS`) this returns the code
 * itself, so the app behaves exactly as it did before this feature existed. Any other language —
 * a content-only one like Khmer, or one the backend still lists as built in that this build no
 * longer translates — takes the other branch: the org's fallback from Settings ▸ Language when
 * that is a language we ship, English otherwise.
 */
export function uiLocaleFor(code: string): SupportedLang {
  const entry = orgLanguage(code)
  const target = entry?.has_ui_bundle ? entry.code : entry?.ui_fallback_code
  return isSupportedLang(target) ? target : 'en'
}

function isSupportedLang(v: string | undefined): v is SupportedLang {
  return !!v && (SUPPORTED_LANGS as readonly string[]).includes(v)
}
