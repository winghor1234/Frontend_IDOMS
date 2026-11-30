import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AcceptInvitePage } from '../accept-invite-page'

const h = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  navigate: vi.fn(),
  apply: vi.fn(),
}))

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
  }),
}))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => h.navigate,
  useSearch: () => ({ token: 'invite-token' }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/app/layouts/auth-layout', () => ({
  AuthLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/core/auth/remembered-identifier', () => ({
  rememberedIdentifier: { apply: h.apply },
}))
vi.mock('@/modules/platform/users/api/mutations', () => ({
  useAcceptInviteMutation: () => ({
    mutateAsync: h.mutateAsync,
    isPending: false,
  }),
}))

const ENVELOPE = {
  access_token: 'a',
  refresh_token: 'r',
  token_type: 'bearer',
  expires_in: 900,
}

async function accept() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('authShared.password'), 'MyOwn4567')
  await user.type(
    screen.getByLabelText('authShared.confirmPassword'),
    'MyOwn4567'
  )
  await user.click(screen.getByRole('button', { name: 'acceptInvite.submit' }))
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('AcceptInvitePage — the hand-off to /login', () => {
  it('remembers the new username so /login opens pre-filled, and says what it is', async () => {
    h.mutateAsync.mockResolvedValue({ ...ENVELOPE, username: 'noy.k' })
    render(<AcceptInvitePage />)
    await accept()

    await waitFor(() =>
      expect(h.navigate).toHaveBeenCalledWith({ to: '/login' })
    )
    expect(h.mutateAsync).toHaveBeenCalledWith({
      token: 'invite-token',
      password: 'MyOwn4567',
      name: undefined,
    })
    expect(h.apply).toHaveBeenCalledWith('noy.k', true)
    expect(toast.success).toHaveBeenCalledWith('acceptInvite.success', {
      description: 'acceptInvite.yourUsername {"username":"noy.k"}',
    })
  })

  it('leaves the pre-fill alone for an email-only account', async () => {
    h.mutateAsync.mockResolvedValue({ ...ENVELOPE, username: null })
    render(<AcceptInvitePage />)
    await accept()

    await waitFor(() =>
      expect(h.navigate).toHaveBeenCalledWith({ to: '/login' })
    )
    expect(h.apply).not.toHaveBeenCalled()
    const [, options] = vi.mocked(toast.success).mock.calls[0]
    expect(options?.description).toBeFalsy()
  })
})
