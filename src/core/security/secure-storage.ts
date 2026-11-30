import SecureLS from 'secure-ls'

type StorageKey = string

/**
 * Which browser store a value lives in.
 *
 * `'local'` is localStorage: it survives closing the browser, and it is the DEFAULT
 * everywhere — every caller that predates "Keep me signed in" keeps behaving exactly as it
 * did. `'session'` is sessionStorage: scoped to one tab and gone when the browser closes.
 * Only an explicitly UNTICKED sign-in ever puts anything there.
 *
 * The same key is never held in both stores at once — see `setString`. That invariant is the
 * point of the whole scope mechanism: a leftover copy in localStorage would sign the next
 * person at a shared desk straight back in, which is precisely what unticking asks not to
 * happen.
 */
export type StorageScope = 'local' | 'session'

function canUseBrowserStorage(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined'
}

function canUseScope(scope: StorageScope): boolean {
  if (!canUseBrowserStorage()) return false
  return scope === 'local' || typeof sessionStorage !== 'undefined'
}

function rawStore(scope: StorageScope): Storage {
  return scope === 'local' ? localStorage : sessionStorage
}

function otherScope(scope: StorageScope): StorageScope {
  return scope === 'local' ? 'session' : 'local'
}

/**
 * secure-ls 2.0.0 does accept a `storage` option (defaulting to localStorage), but its
 * bundled typings omit it. Widening the config here keeps that one gap local and typed,
 * rather than reaching for `any` or a ts-ignore at the construction site.
 */
type SecureLsConfig = NonNullable<ConstructorParameters<typeof SecureLS>[0]> & {
  storage?: Storage
}

const instances: Record<StorageScope, SecureLS | null> = {
  local: null,
  session: null,
}

/**
 * One SecureLS per store. They do not interfere: `metaKey` is a shared constant, but every
 * read and write of it goes through the instance's own `storage`, so each store keeps its own
 * metadata. A consequence worth knowing — because no `encryptionSecret` is configured,
 * secure-ls generates one per key and keeps it in THAT store's metadata, so a value written
 * by one instance is not decryptable by the other. Reads must therefore always pair an
 * instance with its own store; never cross them.
 */
function getSecureLs(scope: StorageScope): SecureLS | null {
  if (!canUseScope(scope)) return null
  const cached = instances[scope]
  if (cached) return cached
  try {
    // The local instance is built exactly as it always was — no `storage` key at all — so
    // nothing about the existing sessions changes. Only the session instance opts out.
    const config: SecureLsConfig =
      scope === 'local'
        ? { encodingType: 'aes', isCompression: false }
        : { encodingType: 'aes', isCompression: false, storage: sessionStorage }
    const built = new SecureLS(config)
    instances[scope] = built
    return built
  } catch {
    instances[scope] = null
    return null
  }
}

/**
 * secure-ls encrypts with CryptoJS AES, whose output is always the base64 of an OpenSSL
 * salted blob — i.e. it always begins with the base64 of the literal "Salted__". Nothing we
 * ever stored in plaintext (JWTs, ids) looks like that, so this cleanly separates "this is
 * ciphertext we can no longer read" from "this predates encryption".
 */
const SECURE_LS_AES_PREFIX = 'U2FsdGVkX1'

function isSecureLsCiphertext(raw: string): boolean {
  return raw.startsWith(SECURE_LS_AES_PREFIX)
}

/** Is this key present in that store at all? Raw — no decryption, no instance built. */
function hasIn(scope: StorageScope, key: StorageKey): boolean {
  if (!canUseScope(scope)) return false
  try {
    return rawStore(scope).getItem(key) !== null
  } catch {
    return false
  }
}

function readFrom(scope: StorageScope, key: StorageKey): string | null {
  if (!canUseScope(scope)) return null
  const store = rawStore(scope)
  const ls = getSecureLs(scope)

  // secure-ls unavailable: `writeTo` wrote plaintext, so read plaintext. This branch is
  // symmetric with how the value was stored, so it never yields garbage.
  if (!ls) {
    try {
      const raw = store.getItem(key)
      return raw || null
    } catch {
      return null
    }
  }

  try {
    // secure-ls answers '' (not null) for a key it doesn't hold.
    const value = ls.get(key) as unknown
    return typeof value === 'string' && value !== '' ? value : null
  } catch {
    // secure-ls throws "Could not parse JSON" for BOTH cases below and cannot tell them
    // apart itself, so the caller has to.
    try {
      const raw = store.getItem(key)
      if (!raw) return null
      if (isSecureLsCiphertext(raw)) {
        // Undecryptable ciphertext (rotated key / corrupt entry). Returning the raw
        // bytes, as this used to, hands every route guard a truthy "token" that can
        // never authenticate: the app looks signed in while every request 401s, forever.
        store.removeItem(key)
        return null
      }
      // Legacy plaintext from a build that predates encryption — keep the session
      // working; the next `setString` re-encrypts it.
      return raw
    } catch {
      return null
    }
  }
}

function writeTo(scope: StorageScope, key: StorageKey, value: string): void {
  if (!canUseScope(scope)) return
  try {
    const ls = getSecureLs(scope)
    if (!ls) throw new Error('secure-ls unavailable')
    ls.set(key, value)
  } catch {
    try {
      rawStore(scope).setItem(key, value)
    } catch {
      // ignore
    }
  }
}

function removeFrom(scope: StorageScope, key: StorageKey): void {
  if (!canUseScope(scope)) return
  try {
    const ls = getSecureLs(scope)
    if (!ls) throw new Error('secure-ls unavailable')
    ls.remove(key)
  } catch {
    try {
      rawStore(scope).removeItem(key)
    } catch {
      // ignore
    }
  }
}

export const secureStorage = {
  /**
   * Reads the SESSION store first and falls back to LOCAL.
   *
   * Session wins because it is the newer, narrower store: if a tab-scoped sign-in is live,
   * that is the session, full stop. The local fallback is what lets someone who was already
   * signed in before any of this shipped stay signed in — there is no migration step.
   *
   * The raw `hasIn` check keeps the common path free: sessions are local unless someone
   * unticked the box, so the usual read never decrypts anything in the session store and
   * never even constructs its SecureLS instance.
   */
  getString(key: StorageKey): string | null {
    if (hasIn('session', key)) {
      const scoped = readFrom('session', key)
      if (scoped !== null) return scoped
    }
    return readFrom('local', key)
  },

  /**
   * `scope` defaults to `'local'`, so every pre-existing call site writes exactly where it
   * always did.
   *
   * The other store is cleared BEFORE the write, not after. If the order were reversed and
   * the clear failed, the key would momentarily exist in both stores — the one state this
   * whole mechanism exists to prevent. Clearing first can at worst leave neither, which
   * merely signs the user out.
   */
  setString(
    key: StorageKey,
    value: string,
    scope: StorageScope = 'local'
  ): void {
    removeFrom(otherScope(scope), key)
    writeTo(scope, key, value)
  },

  /** Removes from BOTH stores — a sign-out must not leave a copy anywhere. */
  remove(key: StorageKey): void {
    removeFrom('local', key)
    removeFrom('session', key)
  },

  /** Presence check that never decrypts. Used to resolve which store owns the session. */
  hasIn,

  /**
   * Remove a key from ONE store. `remove` (both stores) is what a sign-out wants; this is for
   * the narrower case of clearing a stale copy out of the store the session is NOT in, while
   * leaving the live one alone.
   */
  removeIn: removeFrom,
} as const
