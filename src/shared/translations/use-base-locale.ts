import { authStore } from '@/core/auth/auth-store'
import { SUPPORTED_LANGS, type SupportedLang } from '@/routes/__root'

/** The product default when `/me` has not answered yet, or predates the field. */
const FALLBACK: SupportedLang = 'lo'

/**
 * The signed-in organization's authoring language.
 *
 * Read from the `/me` snapshot already on the auth store rather than fetched — every screen
 * that needs it is behind auth, and a second request for a value that never changes would be
 * one more thing to keep in sync.
 *
 * Falls back to `lo` rather than `en`: this is a Lao-first product, and an org whose `/me`
 * predates the field is far likelier to author in Lao than in English.
 */
export function useContentBaseLocale(): SupportedLang {
  const org = authStore((s) => s.organization)
  const raw = org?.content_base_locale?.trim().toLowerCase().split(/[-_]/)[0]
  return (SUPPORTED_LANGS as readonly string[]).includes(raw ?? '')
    ? (raw as SupportedLang)
    : FALLBACK
}
