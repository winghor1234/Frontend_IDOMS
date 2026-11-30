import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { CommandPalette } from '../CommandPalette'
import { paletteStore } from '../palette-store'
import type { RecentEntry } from '../recents-store'

const { navigate, canCheckImpl, readRecentsMock, pushRecentMock } = vi.hoisted(
  () => ({
    navigate: vi.fn(),
    canCheckImpl: { current: (_permission?: string): boolean => true },
    readRecentsMock: vi.fn(() => [] as RecentEntry[]),
    pushRecentMock: vi.fn(),
  })
)

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
// The bare key comes back (with the query, where a string interpolates one), so an assertion
// can tell which translation was asked for.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values?.query ? `${key}:${values.query}` : key,
  }),
}))
vi.mock('@/core/permissions/permission-hooks', () => ({
  useCanCheck: () => (permission?: string) => canCheckImpl.current(permission),
}))
// Real `matchesQuery` (the palette and the sidebar filter must agree on what matches); only the
// hook that reads the auth store is replaced.
vi.mock(
  '@/shared/components/layout/sidebar-sections',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('@/shared/components/layout/sidebar-sections')
    >()),
    useNavSections: () => [
      {
        label: 'Platform',
        icon: 'Users',
        items: [
          { path: '/platform/users', label: 'Users', icon: 'Users' },
          { path: '/platform/roles', label: 'Roles', icon: 'Shield' },
        ],
      },
    ],
  })
)
vi.mock('../recents-store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../recents-store')>()),
  readRecents: () => readRecentsMock(),
  pushRecent: (entry: unknown) => pushRecentMock(entry),
}))

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.scrollIntoView ??= () => {}
})

function openPalette() {
  render(<CommandPalette onShortcuts={vi.fn()} />)
  act(() => paletteStore.getState().openPalette())
}

const input = () => screen.getByPlaceholderText('search.placeholder')

describe('CommandPalette', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    canCheckImpl.current = () => true
    readRecentsMock.mockReturnValue([])
  })

  afterEach(() => {
    act(() => paletteStore.getState().closePalette())
    cleanup()
  })

  it('opens on the pages the person can reach', () => {
    openPalette()

    expect(screen.getByText('search.groups.navigation')).toBeTruthy()
    expect(screen.getByRole('option', { name: /Users/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: /Roles/ })).toBeTruthy()
  })

  it('narrows the list as the query is typed', async () => {
    openPalette()

    await userEvent.type(input(), 'rol')

    expect(screen.getByRole('option', { name: /Roles/ })).toBeTruthy()
    expect(screen.queryByRole('option', { name: /Users/ })).toBeNull()
  })

  it('opens the selected page, remembers it, and closes', async () => {
    openPalette()
    await userEvent.type(input(), 'rol')

    await userEvent.keyboard('{Enter}')

    expect(navigate).toHaveBeenCalledWith({ href: '/platform/roles' })
    expect(pushRecentMock).toHaveBeenCalledWith(
      expect.objectContaining({ route: '/platform/roles', label: 'Roles' })
    )
    expect(paletteStore.getState().open).toBe(false)
  })

  it('shows a page opened before under Recent, and only while the query is empty', async () => {
    readRecentsMock.mockReturnValue([
      {
        value: 'nav:/platform/roles',
        label: 'Roles',
        sublabel: 'Platform',
        route: '/platform/roles',
        at: 1,
      },
    ])
    openPalette()

    expect(screen.getByText('search.groups.recent')).toBeTruthy()

    await userEvent.type(input(), 'use')
    expect(screen.queryByText('search.groups.recent')).toBeNull()
  })

  it('offers the Trash Center when nothing matches, and opens it', async () => {
    openPalette()
    await userEvent.type(input(), 'zzz')

    expect(screen.getByText('search.states.noResultsTitle:zzz')).toBeTruthy()
    expect(
      screen.getByRole('option', { name: /search.suggestions.trash/ })
    ).toBeTruthy()

    await userEvent.keyboard('{Enter}')
    expect(navigate).toHaveBeenCalledWith({ href: '/trash' })
  })

  it('offers no Trash suggestion to someone who cannot open it', async () => {
    canCheckImpl.current = (permission) => permission !== 'modules.restore'
    openPalette()

    await userEvent.type(input(), 'zzz')

    expect(screen.getByText('search.states.noResultsTitle:zzz')).toBeTruthy()
    expect(screen.queryByRole('option')).toBeNull()
  })
})
