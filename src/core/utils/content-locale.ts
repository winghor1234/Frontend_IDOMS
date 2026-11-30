import i18next from 'i18next'

/**
 * Tells the API which language to resolve VENDOR-AUTHORED text into — an entity's name or
 * description, say.
 *
 * NOT a UI-string concern, and deliberately separate from it: the interface is translated
 * in the browser from bundles this app ships, while this text lives in the tenant's own
 * database and only the server can resolve it (with a fallback to the organization's base
 * language for locales the vendor has not filled in yet).
 *
 * Base tag only (`lo-LA` -> `lo`), matching `CONTENT_LOCALES` on the backend. When i18next
 * has no language yet — the first paint, before `changeLanguage` runs — this sends nothing,
 * and the API falls back to the organization's base language, which is exactly the
 * behaviour that shipped before content translation existed.
 *
 * `X-Content-Locale` MUST be listed in the backend's CORS `allowedHeaders`
 * (`nafri-backend/src/config/cors.ts`) or the preflight fails and the request never
 * leaves the browser.
 */
export function contentLocaleHeaders(): Record<string, string> {
  const base = i18next.language?.trim().toLowerCase().split(/[-_]/)[0]
  return base ? { 'X-Content-Locale': base } : {}
}
