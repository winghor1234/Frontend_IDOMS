import { useSearch } from '@tanstack/react-router'
import * as React from 'react'
import type { ContentLang } from '@/shared/translations'

/**
 * One-shot: `?lang=<code>` selects/scrolls to that language once the card has real locale
 * data to act on, and never again after that.
 *
 * `?lang` is the INTERFACE language (declared once at the root route, retained across every
 * navigation, rewritten by the topbar switcher) — not a content-locale param. Reading it here
 * without a `validateSearch` on this route matches the working pattern in `LanguageSwitcher`
 * (`useSearch({ strict: false })`).
 *
 * Being one-shot is load-bearing, not a nicety: without it, switching the interface language
 * mid-edit would yank the active translation panel out from under the operator on every
 * switcher click, and in All-languages mode would re-scroll the list on every click too. The
 * effect waits for `locales` to actually be populated — empty while an edit page's fetch is
 * still in flight — makes its one and only decision, then latches: a later change to `locales`
 * or `search.lang` (the org's languages changing, the switcher firing) can never re-trigger it.
 *
 * Returns `null` when `lang` is absent, equals the base locale (it has no panel to open), or
 * names a locale this org does not currently publish content in. A content-only language
 * (enabled for content but with no UI bundle) can never reach here at all, since `?lang` only
 * ever carries a language this app ships chrome for.
 */
export function useTranslationsDeepLinkLocale(
  base: ContentLang,
  locales: readonly ContentLang[]
): ContentLang | null {
  const search = useSearch({ strict: false }) as { lang?: string }
  const [resolved, setResolved] = React.useState<ContentLang | null>(null)
  const consumedRef = React.useRef(false)

  React.useEffect(() => {
    if (consumedRef.current || locales.length === 0) return
    consumedRef.current = true // latch regardless of outcome — this is the only attempt, ever
    const lang = search.lang
    if (lang && lang !== base && locales.includes(lang)) setResolved(lang)
  }, [base, locales, search.lang])

  return resolved
}
