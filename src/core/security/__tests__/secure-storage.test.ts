import { describe, expect, it, vi } from 'vitest'

describe('secureStorage', () => {
  it('returns null when localStorage is unavailable', () => {
    vi.resetModules()
    const original = globalThis.localStorage
    delete (globalThis as any).localStorage
    return import('@/core/security/secure-storage').then(
      ({ secureStorage }) => {
        expect(secureStorage.getString('k')).toBeNull()
        globalThis.localStorage = original
      }
    )
  })

  /**
   * secure-ls is available but cannot decrypt (rotated key, corrupt entry). The raw
   * localStorage value here is the AES ciphertext — returning it used to hand every route
   * guard a truthy "token" that can never authenticate, so the app looked signed in while
   * every request 401'd. Drop the entry instead.
   */
  it('drops the entry when secure-ls cannot decrypt, rather than returning ciphertext', async () => {
    vi.resetModules()
    vi.doMock('secure-ls', () => {
      return {
        default: class SecureLSMock {
          get() {
            throw new Error('boom')
          }
          set() {}
          remove() {}
        },
      }
    })

    const getItem = vi.fn(() => 'U2FsdGVkX1+ciphertext')
    const setItem = vi.fn()
    const removeItem = vi.fn()

    globalThis.localStorage = { getItem, setItem, removeItem } as any

    const { secureStorage } = await import('@/core/security/secure-storage')
    expect(secureStorage.getString('k')).toBeNull()
    expect(removeItem).toHaveBeenCalledWith('k')
  })

  /**
   * secure-ls throws the SAME "Could not parse JSON" for a legacy plaintext value as it
   * does for ciphertext it can't decrypt, so the caller has to tell them apart. A plaintext
   * token predating encryption must still sign the user in — the next write re-encrypts it.
   */
  it('keeps a legacy plaintext value that secure-ls cannot parse', async () => {
    vi.resetModules()
    vi.doMock('secure-ls', () => {
      return {
        default: class SecureLSMock {
          get() {
            throw new Error('Could not parse JSON')
          }
          set() {}
          remove() {}
        },
      }
    })

    const removeItem = vi.fn()
    globalThis.localStorage = {
      getItem: vi.fn(() => 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig'),
      setItem: vi.fn(),
      removeItem,
    } as any

    const { secureStorage } = await import('@/core/security/secure-storage')
    expect(secureStorage.getString('bs_access_token')).toBe(
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig'
    )
    expect(removeItem).not.toHaveBeenCalled()
  })

  /** secure-ls itself unusable: `setString` writes plaintext, so `getString` reads it. */
  it('reads plaintext when secure-ls is unavailable, matching how it was written', async () => {
    vi.resetModules()
    vi.doMock('secure-ls', () => {
      return {
        default: class SecureLSMock {
          constructor() {
            throw new Error('unavailable')
          }
        },
      }
    })

    const getItem = vi.fn(() => 'raw')
    const setItem = vi.fn()
    const removeItem = vi.fn()

    globalThis.localStorage = { getItem, setItem, removeItem } as any

    const { secureStorage } = await import('@/core/security/secure-storage')
    expect(secureStorage.getString('k')).toBe('raw')
    secureStorage.setString('k', 'v')
    secureStorage.remove('k')

    expect(setItem).toHaveBeenCalledWith('k', 'v')
    expect(removeItem).toHaveBeenCalledWith('k')
  })

  it('treats the empty string secure-ls returns for a missing key as null', async () => {
    vi.resetModules()
    vi.doMock('secure-ls', () => {
      return {
        default: class SecureLSMock {
          get() {
            return ''
          }
          set() {}
          remove() {}
        },
      }
    })

    globalThis.localStorage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    } as any

    const { secureStorage } = await import('@/core/security/secure-storage')
    expect(secureStorage.getString('missing')).toBeNull()
  })
})
