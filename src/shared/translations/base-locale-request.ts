import { authStore } from '@/core/auth/auth-store'
import { SUPPORTED_LANGS, type SupportedLang } from '@/routes/__root'

const FALLBACK: SupportedLang = 'lo'

function normalize(raw: string | null | undefined): SupportedLang {
  const base = raw?.trim().toLowerCase().split(/[-_]/)[0]
  return (SUPPORTED_LANGS as readonly string[]).includes(base ?? '')
    ? (base as SupportedLang)
    : FALLBACK
}

/** The signed-in organization's authoring language, read off the `/me` snapshot. */
export function contentBaseLocale(): SupportedLang {
  return normalize(authStore.getState().organization?.content_base_locale)
}

/**
 * Request options that pin a read to the organization's BASE language.
 *
 * EVERY EDIT FORM MUST USE THIS, and the reason is a data-loss bug rather than a nicety.
 *
 * A normal read resolves entity text into the viewer's language — that is the whole point of
 * the feature. But an edit form seeds its `name` field from that read and posts it straight
 * back, so a vendor browsing in English who opens a category and changes its display order
 * would write the ENGLISH string into `category.name`, silently destroying the Lao base value
 * every other locale falls back to.
 *
 * Pinning the fetch to the base locale makes the form show, and therefore return, the value it
 * is actually editing. The per-call header wins because `fetcher` merges `init.headers` last,
 * after the ambient `contentLocaleHeaders()`.
 *
 * The server also refuses to overwrite a base value with an unchanged non-base echo — see
 * `dropResolvedEchoes`. That is the safety net; this is the fix.
 */
export function baseLocaleRequest(): { headers: Record<string, string> } {
  return { headers: { 'X-Content-Locale': contentBaseLocale() } }
}
