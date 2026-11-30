import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type PlatformNotification,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '@/modules/notifications/api/queries'

import { NotificationsPopover } from '../notifications-popover'

const navigate = vi.fn()
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('@/modules/notifications/api/queries')
vi.mock('@/core/auth/auth-store', () => ({
  authStore: (select: (s: { user: { id: string } }) => unknown) =>
    select({ user: { id: '1' } }),
}))

const markRead = vi.fn()

function notification(
  overrides: Partial<PlatformNotification> = {}
): PlatformNotification {
  return {
    id: 'n1',
    type: 'example.thing.happened',
    title: 'Something happened to REF-00007',
    body: 'REF-00007',
    link: '/platform/users/7',
    read_at: null,
    created_at: '2026-09-29T02:00:00.000Z',
    ...overrides,
  }
}

async function openWith(items: PlatformNotification[]) {
  vi.mocked(useNotificationsQuery).mockReturnValue({
    data: items,
    isLoading: false,
    isError: false,
  } as never)
  render(<NotificationsPopover />)
  await userEvent.click(screen.getByRole('button', { name: /Notifications/ }))
}

describe('NotificationsPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useMarkNotificationReadMutation).mockReturnValue({
      mutate: markRead,
    } as never)
    vi.mocked(useMarkAllNotificationsReadMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never)
  })

  it('opens an unread notification: goes to its link, marks it read, and closes', async () => {
    await openWith([notification()])

    await userEvent.click(
      screen.getByRole('button', { name: /Something happened to REF-00007/ })
    )

    expect(navigate).toHaveBeenCalledWith({ href: '/platform/users/7' })
    expect(markRead).toHaveBeenCalledWith('n1')
    await waitFor(() => expect(screen.queryByText('REF-00007')).toBeNull())
  })

  it('does not re-mark an already-read notification, but still follows its link', async () => {
    await openWith([notification({ read_at: '2026-09-29T03:00:00.000Z' })])

    await userEvent.click(screen.getByRole('button', { name: /REF-00007/ }))

    expect(navigate).toHaveBeenCalledWith({ href: '/platform/users/7' })
    expect(markRead).not.toHaveBeenCalled()
  })

  it('keeps a notification with no link as plain text — nothing to click', async () => {
    await openWith([notification({ link: null })])

    expect(screen.getByText('REF-00007')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /REF-00007/ })).toBeNull()
  })

  it.each(['https://evil.example/phish', '//evil.example/phish'])(
    'never follows %s — only in-app paths are links',
    async (link) => {
      await openWith([notification({ link })])

      expect(screen.queryByRole('button', { name: /REF-00007/ })).toBeNull()
      expect(navigate).not.toHaveBeenCalled()
    }
  )

  it('shows the server title for a type the portal has no bundle for', async () => {
    await openWith([notification({ link: null })])

    expect(screen.getByText('Something happened to REF-00007')).toBeTruthy()
  })
})
