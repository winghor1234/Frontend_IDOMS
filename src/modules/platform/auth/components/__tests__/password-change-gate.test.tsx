import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/api/api-error'

import { PasswordChangeGate } from '../password-change-gate'

const h = vi.hoisted(() => ({
  mustChange: true,
  mutate: vi.fn(),
  mutation: { isPending: false, isError: false, error: null as unknown },
  logout: vi.fn(async () => {}),
  navigate: vi.fn(async () => {}),
}))

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => h.navigate }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
// The guest canvas brings a language switcher that needs the whole app; the card is enough.
vi.mock('@/app/layouts/auth-layout', () => ({
  AuthLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/core/auth/auth-hooks', () => ({
  useMustChangePassword: () => h.mustChange,
}))
vi.mock('@/core/auth/auth-service', () => ({
  authService: { logout: h.logout },
}))
vi.mock('@/modules/platform/auth/api/mutations', () => ({
  useFirstPasswordChangeMutation: () => ({ mutate: h.mutate, ...h.mutation }),
}))

function renderGate() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PasswordChangeGate>
        <p>the app</p>
      </PasswordChangeGate>
    </QueryClientProvider>
  )
}

async function fillIn(current: string, next: string, confirm = next) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('passwordGate.current'), current)
  await user.type(screen.getByLabelText('passwordGate.newPassword'), next)
  await user.type(screen.getByLabelText('authShared.confirmPassword'), confirm)
  await user.click(screen.getByRole('button', { name: 'passwordGate.submit' }))
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  h.mustChange = true
  h.mutation = { isPending: false, isError: false, error: null }
})

describe('PasswordChangeGate', () => {
  it('renders the app untouched when no password change is due', () => {
    h.mustChange = false
    renderGate()
    expect(screen.getByText('the app')).toBeInTheDocument()
    expect(screen.queryByText('passwordGate.title')).not.toBeInTheDocument()
  })

  it('swaps the whole app for the card while an admin-set password stands', () => {
    renderGate()
    expect(screen.getByText('passwordGate.title')).toBeInTheDocument()
    expect(screen.queryByText('the app')).not.toBeInTheDocument()
  })

  it('sends the given password and the new one to /me/change-password', async () => {
    renderGate()
    await fillIn('Given123', 'MyOwn4567')

    await waitFor(() => expect(h.mutate).toHaveBeenCalledTimes(1))
    expect(h.mutate.mock.calls[0][0]).toEqual({
      current_password: 'Given123',
      new_password: 'MyOwn4567',
    })
  })

  it('asks for the given password before sending anything', async () => {
    renderGate()
    const user = userEvent.setup()
    await user.type(
      screen.getByLabelText('passwordGate.newPassword'),
      'MyOwn4567'
    )
    await user.type(
      screen.getByLabelText('authShared.confirmPassword'),
      'MyOwn4567'
    )
    await user.click(
      screen.getByRole('button', { name: 'passwordGate.submit' })
    )

    expect(
      await screen.findByText('passwordGate.errors.currentRequired')
    ).toBeInTheDocument()
    expect(h.mutate).not.toHaveBeenCalled()
  })

  it('refuses to keep the password it was given', async () => {
    renderGate()
    await fillIn('Given123', 'Given123')

    expect(
      await screen.findByText('passwordGate.errors.sameAsCurrent')
    ).toBeInTheDocument()
    expect(h.mutate).not.toHaveBeenCalled()
  })

  it('shows a wrong current password inline — and signs nobody out', () => {
    h.mutation = {
      isPending: false,
      isError: true,
      error: new ApiError('Current password is incorrect', 401),
    }
    renderGate()

    expect(
      screen.getByText('passwordGate.errors.currentIncorrect')
    ).toBeInTheDocument()
    expect(h.logout).not.toHaveBeenCalled()
    expect(h.navigate).not.toHaveBeenCalled()
  })

  it("puts the server's refusal of the new password under the fields, not the generic line", async () => {
    const reason = 'Password must include at least one letter and one digit'
    const err = new ApiError(reason, 422, reason, 'validation_error')
    h.mutation = { isPending: false, isError: true, error: err }
    h.mutate.mockImplementationOnce(
      (_vars: unknown, opts?: { onError?: (e: unknown) => void }) =>
        opts?.onError?.(err)
    )
    renderGate()
    await fillIn('Given123', 'MyOwn4567')

    expect(await screen.findByText(reason)).toBeInTheDocument()
    expect(
      screen.queryByText('passwordGate.errors.failed')
    ).not.toBeInTheDocument()
  })

  it('offers a way out: Sign out ends the session and goes to /login', async () => {
    renderGate()
    await userEvent.click(
      screen.getByRole('button', { name: 'passwordGate.signOut' })
    )

    await waitFor(() =>
      expect(h.navigate).toHaveBeenCalledWith({ to: '/login', replace: true })
    )
    expect(h.logout).toHaveBeenCalledTimes(1)
  })
})
