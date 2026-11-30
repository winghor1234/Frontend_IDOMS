import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The sign-in pre-fill, now that the ID can be a username. What is under test is the key
 * bookkeeping — the one-time move off the pre-username key, and that "unticked" and "renamed"
 * never leave a stale ID behind — so the encrypted store is a plain map here.
 */
const store = vi.hoisted(() => new Map<string, string>())

vi.mock('@/core/security/secure-storage', () => ({
  secureStorage: {
    getString: (key: string) => store.get(key) ?? null,
    setString: (key: string, value: string) => void store.set(key, value),
    remove: (key: string) => void store.delete(key),
  },
}))

import { rememberedIdentifier } from '@/core/auth/remembered-identifier'

const KEY = 'bs_remembered_identifier'
const LEGACY_KEY = 'bs_remembered_email'

beforeEach(() => store.clear())

describe('rememberedIdentifier — the pre-username key', () => {
  it('moves the old pre-fill to the new key once, and deletes the old key', () => {
    store.set(LEGACY_KEY, 'owner@demo.test')

    expect(rememberedIdentifier.read()).toBe('owner@demo.test')
    expect(store.get(KEY)).toBe('owner@demo.test')
    expect(store.has(LEGACY_KEY)).toBe(false)
    // …and from then on it is read from the new key alone.
    expect(rememberedIdentifier.read()).toBe('owner@demo.test')
  })

  it('drops a blank old value rather than carrying it over', () => {
    store.set(LEGACY_KEY, '   ')

    expect(rememberedIdentifier.read()).toBeNull()
    expect(store.size).toBe(0)
  })

  it('leaves the old key alone when the new one is already set', () => {
    store.set(KEY, 'noy.k')
    store.set(LEGACY_KEY, 'owner@demo.test')

    expect(rememberedIdentifier.read()).toBe('noy.k')
  })

  it('unticking erases BOTH keys — an untick must leave no trace', () => {
    store.set(KEY, 'noy.k')
    store.set(LEGACY_KEY, 'noy@shop.test')

    rememberedIdentifier.apply('noy.k', false)

    expect(store.size).toBe(0)
  })
})

describe('rememberedIdentifier.apply', () => {
  it('remembers a username exactly like an email, trimmed', () => {
    rememberedIdentifier.apply('  noy.k  ', true)
    expect(rememberedIdentifier.read()).toBe('noy.k')
  })

  it('erases on a blank identifier even when ticked', () => {
    store.set(KEY, 'noy.k')
    rememberedIdentifier.apply('  ', true)
    expect(store.has(KEY)).toBe(false)
  })
})

describe('rememberedIdentifier.replace — a sign-in ID changed in My Account', () => {
  it('follows the rename, matching the old ID case-insensitively', () => {
    store.set(KEY, 'noy.k')
    rememberedIdentifier.replace('NOY.K', 'noy')
    expect(store.get(KEY)).toBe('noy')
  })

  it('erases the pre-fill when there is nothing left to move it to', () => {
    store.set(KEY, 'noy@shop.test')
    rememberedIdentifier.replace('noy@shop.test', null)
    expect(store.has(KEY)).toBe(false)
  })

  it('leaves a device that remembers somebody else alone', () => {
    store.set(KEY, 'somchai')
    rememberedIdentifier.replace('noy.k', 'noy')
    expect(store.get(KEY)).toBe('somchai')
  })

  it('never creates a pre-fill on a device that remembers nobody', () => {
    rememberedIdentifier.replace('noy.k', 'noy')
    expect(store.size).toBe(0)
  })

  it('does nothing when there was no old ID (a first username being added)', () => {
    store.set(KEY, 'noy@shop.test')
    rememberedIdentifier.replace(null, 'noy')
    expect(store.get(KEY)).toBe('noy@shop.test')
  })
})
