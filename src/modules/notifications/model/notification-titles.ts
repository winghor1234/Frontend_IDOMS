import type { TFunction } from 'i18next'

/**
 * What the portal shows for a notification, decided by its `type` (M2.9).
 *
 * The server writes an English `title` (and a neutral `body`, e.g. a document reference) because
 * it does not know the reader's language — so the portal renders its own localised title for every
 * type it knows and falls back to the server's for one it does not (a type from a newer backend, or
 * from a feature with no bundle yet). The starter ships no feature that emits a type, so the table
 * is empty and every notification shows the server's title.
 *
 * To localise a type: add a row here, put its keys in an `i18n/type-titles/*` bundle (an `en.ts`
 * and a `lo.ts`) registered from `core/i18n/register-all.ts`, and add a case to
 * `notification-titles.test.ts`. Each row calls the translation function with a string literal on
 * purpose — a lookup by a computed key would bypass the i18n key-usage linter, which is what
 * catches a type whose translation was never written.
 */
const TITLES = new Map<string, (t: TFunction) => string>()

export function notificationTitle(
  notification: { type: string; title: string },
  t: TFunction
): string {
  return TITLES.get(notification.type)?.(t) ?? notification.title
}

/**
 * The in-app path a notification opens, or `null` when it has none or it is not one we should
 * follow. Only a root-relative path qualifies: a link is data the backend stored, and following an
 * absolute URL (or a protocol-relative `//host`) from a notification would be an open redirect.
 */
export function notificationHref(
  link: string | null | undefined
): string | null {
  if (!link) return null
  if (!link.startsWith('/') || link.startsWith('//')) return null
  return link
}
