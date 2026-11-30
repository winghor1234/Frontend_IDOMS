import { beforeEach, describe, expect, it, vi } from 'vitest'

// Node 26's own experimental `localStorage` global shadows jsdom's and is undefined unless
// `--localstorage-file` is passed — this repo's `vitest.setup.ts` carries no shim for it (see
// memory `node26-localstorage-test-failures`), so each file that touches storage installs its
// own. Hoisted above the imports below on the same principle as a zustand `persist` store:
// nothing here reads it at module-load time, but there is no benefit to risking the ordering.
vi.hoisted(() => {
  const mem = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, String(v)),
      removeItem: (k: string) => void mem.delete(k),
      clear: () => mem.clear(),
      key: (i: number) => [...mem.keys()][i] ?? null,
      get length() {
        return mem.size
      },
    },
  })
})

import {
  clearRecents,
  pushRecent,
  type RecentEntry,
  readRecents,
  recentToPaletteItem,
} from '../recents-store'

const STORAGE_KEY = 'nafri.search.recents.v1'

function entry(
  overrides: Partial<Omit<RecentEntry, 'at'>> = {}
): Omit<RecentEntry, 'at'> {
  return {
    value: 'nav:/platform/users',
    label: 'Users',
    sublabel: 'Platform',
    route: '/platform/users',
    icon: 'Users',
    ...overrides,
  }
}

describe('recents-store', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('reads back what was pushed, newest first', () => {
    pushRecent(entry())
    pushRecent(
      entry({ value: 'nav:/platform/roles', route: '/platform/roles' })
    )

    expect(readRecents().map((r) => r.route)).toEqual([
      '/platform/roles',
      '/platform/users',
    ])
  })

  it('dedupes on route and moves the reopened entry to the top', () => {
    pushRecent(entry())
    pushRecent(
      entry({ value: 'nav:/platform/roles', route: '/platform/roles' })
    )
    pushRecent(entry())

    const entries = readRecents()
    expect(entries).toHaveLength(2)
    expect(entries[0]?.route).toBe('/platform/users')
  })

  it('keeps the eight most recent', () => {
    for (let i = 0; i < 12; i++) {
      pushRecent(entry({ value: `nav:/p/${i}`, route: `/p/${i}` }))
    }

    const entries = readRecents()
    expect(entries).toHaveLength(8)
    expect(entries[0]?.route).toBe('/p/11')
    expect(entries[7]?.route).toBe('/p/4')
  })

  it('turns an entry into a `recent` palette item', () => {
    pushRecent(entry())
    const [stored] = readRecents()

    expect(recentToPaletteItem(stored!)).toEqual({
      kind: 'recent',
      value: 'recent:nav:/platform/users',
      label: 'Users',
      sublabel: 'Platform',
      icon: 'Users',
      route: '/platform/users',
    })
  })

  it('loads entries an older build wrote (record kinds, extra fields) without leaking them', () => {
    const legacy = [
      {
        kind: 'record',
        value: 'record:products:5',
        label: 'Iced coffee',
        sublabel: null,
        route: '/modules/products/5',
        entityType: 'product',
        recordId: '5',
        at: Date.now(),
      },
    ]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy))

    const [stored] = readRecents()
    const item = recentToPaletteItem(stored!)
    expect(item.kind).toBe('recent')
    expect(item).not.toHaveProperty('entityType')
    expect(item).not.toHaveProperty('recordId')
  })

  it('treats unreadable storage as empty rather than throwing', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(readRecents()).toEqual([])
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ not: 'an array' }))
    expect(readRecents()).toEqual([])
  })

  it('clearRecents empties the store', () => {
    pushRecent(entry())
    clearRecents()
    expect(readRecents()).toEqual([])
  })
})
