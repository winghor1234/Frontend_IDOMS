import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type PlatformNotification,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '@/modules/notifications/api/queries'

import { NotificationsPage } from './notifications-page'

const navigate = vi.fn()
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('@/modules/notifications/api/queries')
// `t` is the identity, so a control is found by the i18n KEY of its label.
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@/shared/components/layout/page-header', () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}))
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

function renderPage(items: PlatformNotification[]) {
  vi.mocked(useNotificationsQuery).mockReturnValue({
    data: items,
    isLoading: false,
  } as never)
  render(<NotificationsPage />)
}

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useMarkNotificationReadMutation).mockReturnValue({
      mutate: markRead,
    } as never)
    vi.mocked(useMarkAllNotificationsReadMutation).mockReturnValue({
      mutateAsync: vi.fn(),
    } as never)
  })

  it('a linked row opens its destination and marks the notification read', async () => {
    renderPage([notification()])

    await userEvent.click(
      screen.getByRole('button', { name: /Something happened to REF-00007/ })
    )

    expect(navigate).toHaveBeenCalledWith({ href: '/platform/users/7' })
    expect(markRead).toHaveBeenCalledWith('n1')
  })

  it('renders the server title for a type the portal has no bundle for', () => {
    renderPage([notification()])

    expect(screen.getByText('Something happened to REF-00007')).toBeTruthy()
  })

  it('leaves a row with no link as plain text, and its mark-as-read control still works', async () => {
    renderPage([notification({ link: null })])

    expect(screen.queryByRole('button', { name: /REF-00007/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'markRead' }))
    expect(markRead).toHaveBeenCalledWith('n1')
    expect(navigate).not.toHaveBeenCalled()
  })
})
