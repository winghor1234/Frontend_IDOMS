import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { RecentEntry } from '../recents-store'
import type { PaletteItem } from '../types'
import { rememberRecent, usePaletteItems } from '../use-palette-items'

const {
  canCheckImpl,
  navResultsMock,
  reachablePaths,
  readRecentsMock,
  clearRecentsMock,
  pushRecentMock,
} = vi.hoisted(() => ({
  canCheckImpl: { current: (_permission?: string): boolean => true },
  navResultsMock: vi.fn((_query: string) => [] as PaletteItem[]),
  /** Every path the sidebar would render for this user. */
  reachablePaths: { current: [] as string[] },
  readRecentsMock: vi.fn(() => [] as RecentEntry[]),
  clearRecentsMock: vi.fn(),
  pushRecentMock: vi.fn(),
}))

// The bare key comes back, so an assertion can tell which translation a row asked for.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@/core/permissions/permission-hooks', () => ({
  useCanCheck: () => (permission?: string) => canCheckImpl.current(permission),
}))
vi.mock('@/shared/components/layout/sidebar-sections', () => ({
  useNavSections: () => [
    { items: reachablePaths.current.map((path) => ({ path })) },
  ],
}))
vi.mock('../use-nav-results', () => ({
  useNavResults: (query: string) => navResultsMock(query),
}))
vi.mock('../recents-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../recents-store')>()
  return {
    ...actual,
    readRecents: () => readRecentsMock(),
    clearRecents: () => clearRecentsMock(),
    pushRecent: (entry: unknown) => pushRecentMock(entry),
  }
})

const navItem = (path: string, label = path): PaletteItem => ({
  kind: 'nav',
  value: `nav:${path}`,
  label,
  sublabel: 'Platform',
  route: path,
})

const recent = (route: string): RecentEntry => ({
  value: `nav:${route}`,
  label: route,
  sublabel: null,
  route,
  at: 1,
})

describe('usePaletteItems', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    canCheckImpl.current = () => true
    reachablePaths.current = []
    navResultsMock.mockReturnValue([])
    readRecentsMock.mockReturnValue([])
  })

  it('with no query shows recents, then the idle page list, in that order', () => {
    reachablePaths.current = ['/dashboard', '/platform/users']
    readRecentsMock.mockReturnValue([recent('/platform/users')])
    navResultsMock.mockReturnValue([navItem('/dashboard')])

    const { result } = renderHook(() => usePaletteItems(''))

    expect(result.current.showRecents).toBe(true)
    expect(result.current.showNoResults).toBe(false)
    expect(result.current.allItems.map((i) => i.value)).toEqual([
      'recent:nav:/platform/users',
      'nav:/dashboard',
    ])
  })

  it('drops a recent whose page is no longer reachable', () => {
    // `/modules/orders` is what an older build stored; `/platform/roles` lost its permission.
    reachablePaths.current = ['/platform/users']
    readRecentsMock.mockReturnValue([
      recent('/modules/orders'),
      recent('/platform/roles'),
      recent('/platform/users'),
    ])

    const { result } = renderHook(() => usePaletteItems(''))

    expect(result.current.recentItems.map((i) => i.route)).toEqual([
      '/platform/users',
    ])
  })

  it('hides recents once there is a query, and passes the query to the page search', () => {
    reachablePaths.current = ['/platform/users']
    readRecentsMock.mockReturnValue([recent('/platform/users')])
    navResultsMock.mockReturnValue([navItem('/platform/users', 'Users')])

    const { result } = renderHook(() => usePaletteItems('  us '))

    expect(navResultsMock).toHaveBeenCalledWith('  us ')
    expect(result.current.showRecents).toBe(false)
    expect(result.current.recentItems).toEqual([])
    expect(result.current.trimmed).toBe('us')
    expect(result.current.showNoResults).toBe(false)
    expect(result.current.suggestionItems).toEqual([])
  })

  it('offers "Look in Trash" when a query matches no page', () => {
    const { result } = renderHook(() => usePaletteItems('zzz'))

    expect(result.current.showNoResults).toBe(true)
    expect(result.current.suggestionItems).toEqual([
      {
        kind: 'command',
        value: 'command:trash',
        label: 'search.suggestions.trash',
        sublabel: null,
        icon: 'Trash2',
        route: '/trash',
      },
    ])
    expect(result.current.allItems.map((i) => i.value)).toEqual([
      'command:trash',
    ])
  })

  it('withholds the Trash suggestion from someone who cannot open the Trash Center', () => {
    canCheckImpl.current = (permission) => permission !== 'modules.restore'

    const { result } = renderHook(() => usePaletteItems('zzz'))

    expect(result.current.showNoResults).toBe(true)
    expect(result.current.suggestionItems).toEqual([])
    expect(result.current.allItems).toEqual([])
  })

  it('clearRecentItems clears the store and re-derives an empty list', () => {
    reachablePaths.current = ['/platform/users']
    readRecentsMock.mockReturnValue([recent('/platform/users')])
    const { result } = renderHook(() => usePaletteItems(''))
    expect(result.current.recentItems).toHaveLength(1)

    readRecentsMock.mockReturnValue([])
    act(() => result.current.clearRecentItems())

    expect(clearRecentsMock).toHaveBeenCalledOnce()
    expect(result.current.recentItems).toEqual([])
  })
})

describe('rememberRecent', () => {
  it('stores the page, not the palette bookkeeping around it', () => {
    rememberRecent({
      kind: 'recent',
      value: 'recent:nav:/platform/users',
      label: 'Users',
      sublabel: 'Platform',
      icon: 'Users',
      route: '/platform/users',
    })

    expect(pushRecentMock).toHaveBeenCalledWith({
      value: 'nav:/platform/users',
      label: 'Users',
      sublabel: 'Platform',
      icon: 'Users',
      route: '/platform/users',
    })
  })
})
