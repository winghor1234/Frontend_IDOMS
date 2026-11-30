/**
 * Client mirror of the backend username kernel (`common/validation/username.ts`) — for instant
 * feedback only. The server stays authoritative, and it alone knows the reserved list (`admin`,
 * `root`, …): that answer comes from the availability check, not from here.
 *
 * Shared because two modules validate a username: the Users module's add/edit staff form, and
 * My Account's change-username dialog.
 *
 * Canonical form: lowercase, 3–32 characters of `a-z 0-9 . _ -`, starting and ending with a
 * letter or digit. It never contains "@" — which is how a sign-in box tells a username from an
 * email.
 */
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/

/** NFKC folds full-width input from CJK/Thai keyboards (`ｎｏｙ１` → `noy1`) before lowercasing. */
export function normalizeUsername(raw: string): string {
  return raw.normalize('NFKC').trim().toLowerCase()
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_RE.test(normalizeUsername(raw))
}
