/**
 * The languages this app ships interface bundles for, for PRE-AUTH pickers.
 *
 * WHY A CONSTANT HERE AND A SERVER LIST EVERYWHERE ELSE. Once someone is signed in, the
 * switcher renders `/me`'s `ui_languages`, so an organization that switches Lao off stops
 * offering it. A login screen has no organization yet — there is nothing to scope to and no
 * authenticated call to make — so it offers everything the build actually contains.
 *
 * FLAG CODES ARE COPIED FROM THE SERVER CATALOG (`common/locale/catalog.ts`), not derived
 * here. English is 🇬🇧 by an explicit override there: `en-US` would derive 🇺🇸, and that would be
 * an accident rather than a decision. Keeping the same values means the flag beside "English"
 * does not change the moment a guest signs in.
 *
 * Order matches the server catalog — Lao first, because this is a Lao product.
 */
export interface UiLanguageChoice {
  /** i18next code — what `changeLanguage` takes. */
  code: string
  /** BCP-47 tag for `Intl` and for `/me/preferences.locale`. */
  intl_tag: string
  native_name: string
  english_name: string
  flag_code: string
  /** Root-relative backend path. Resolve with `buildStaticUrl` — the API origin varies. */
  flag_url: string
}

const entry = (
  code: string,
  intl_tag: string,
  native_name: string,
  english_name: string,
  flag_code: string
): UiLanguageChoice => ({
  code,
  intl_tag,
  native_name,
  english_name,
  flag_code,
  flag_url: `/static/flags/${flag_code.toLowerCase()}.svg`,
})

export const UI_LANGUAGE_CHOICES: readonly UiLanguageChoice[] = [
  entry('lo', 'lo-LA', 'ລາວ', 'Lao', 'LA'),
  entry('en', 'en-US', 'English', 'English', 'GB'),
]
