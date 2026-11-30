import type { TFunction } from 'i18next'

/** The parts of a row verdict a server message is built from. */
export interface ServerRejection {
  serverMessage: string | null
  serverCode: string | null
  serverParams: Record<string, string | null> | null
}

/**
 * The server's rejection, in the operator's language when we recognise it.
 *
 * The backend has no i18n, so `serverMessage` is English whatever the operator is reading. A `code`
 * lets us render our own copy instead — and the English fallback is what makes that safe to adopt
 * one rejection at a time: an unrecognised code renders exactly what it rendered before.
 *
 * Three tiers, in order:
 *   1. `<keyPrefix>.serverErrors.<code>` — the module's own wording, which can name its columns;
 *   2. `import.serverErrors.<code>` — shared, for the rejections that are genuinely the same
 *      sentence everywhere. `branchNotFound` would otherwise be written five times, and
 *      `duplicateInFile` is raised by the shared runner for all five importers at once;
 *   3. the backend's English.
 *
 * i18next resolves a key array to the first key that exists, so all three tiers are one lookup.
 *
 * The whole `detail` bag is spread rather than a single `value`: several rejections quote two or
 * three things at once (a unit code, the family it currently has, and the family the sheet asked
 * for). A message that interpolates fewer of them simply ignores the rest.
 */
export function resolveServerMessage(
  t: TFunction,
  keyPrefix: string,
  verdict: ServerRejection
): string {
  const fallback = verdict.serverMessage ?? ''
  if (!verdict.serverCode) return fallback

  return t(
    [
      `${keyPrefix}.serverErrors.${verdict.serverCode}`,
      `import.serverErrors.${verdict.serverCode}`,
    ],
    { ...verdict.serverParams, defaultValue: fallback }
  )
}
