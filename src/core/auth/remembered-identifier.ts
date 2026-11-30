import { secureStorage } from '@/core/security/secure-storage'

/**
 * The sign-in ID to pre-fill on the next visit — a username or an email, whichever the
 * person typed. Never the password — only the identifier.
 *
 * Two rules give this its shape:
 *
 *  - It is written ONLY after the server has confirmed the sign-in. A typo, or an ID
 *    that failed authentication, must never come back as tomorrow's helpful pre-fill.
 *    For a 2FA account "confirmed" means after the code step, not the password one.
 *    (The one other writer is the accept-invite hand-off, which records the username the
 *    server just created — see `accept-invite-page.tsx`.)
 *  - Unticking ERASES it rather than merely skipping the write. Someone who unticks on a
 *    shared machine is asking to leave no trace, and a stale ID from three sign-ins ago
 *    is a trace.
 *
 * Stored in the LOCAL scope on purpose: outliving the browser session is the entire point.
 * It goes through `secureStorage` like everything else here — a sign-in ID on a shared machine
 * is worth no less care than the tokens sitting beside it.
 */
const IDENTIFIER_KEY = 'bs_remembered_identifier'

/**
 * Where builds from before username sign-in kept it, when an email was the only sign-in ID.
 * Moved to {@link IDENTIFIER_KEY} on first read and deleted, so nobody's pre-fill is lost
 * across the deploy.
 */
const LEGACY_EMAIL_KEY = 'bs_remembered_email'

function migrateLegacy(): string | null {
  const legacy = secureStorage.getString(LEGACY_EMAIL_KEY)
  if (legacy === null) return null
  // Write the new key BEFORE deleting the old one: a failure in between leaves a copy,
  // never nothing.
  if (legacy.trim() !== '') secureStorage.setString(IDENTIFIER_KEY, legacy)
  secureStorage.remove(LEGACY_EMAIL_KEY)
  return legacy
}

function read(): string | null {
  const value = secureStorage.getString(IDENTIFIER_KEY) ?? migrateLegacy()
  return value && value.trim() !== '' ? value : null
}

export const rememberedIdentifier = {
  read,

  /**
   * Apply the sign-in's outcome. Call this only once a session actually exists.
   *
   * Deliberately one call rather than a `remember`/`forget` pair at the call sites: pairing
   * them is where "unticking merely skips the write" creeps back in.
   */
  apply(identifier: string, remember: boolean): void {
    const trimmed = identifier.trim()
    // The legacy key goes either way: an untick must not leave the old copy behind.
    secureStorage.remove(LEGACY_EMAIL_KEY)
    if (remember && trimmed !== '') {
      secureStorage.setString(IDENTIFIER_KEY, trimmed)
    } else {
      secureStorage.remove(IDENTIFIER_KEY)
    }
  },

  /**
   * The person changed the sign-in ID this device remembers (My Account). Swap it for the
   * new one — or erase it when there is none — but ONLY when the store still holds `from`:
   * a device that remembers nobody, or somebody else, is left exactly as it is.
   */
  replace(
    from: string | null | undefined,
    to: string | null | undefined
  ): void {
    const current = read()
    if (!current || !from) return
    if (current.toLowerCase() !== from.trim().toLowerCase()) return
    const next = to?.trim()
    if (next) secureStorage.setString(IDENTIFIER_KEY, next)
    else secureStorage.remove(IDENTIFIER_KEY)
  },
}
