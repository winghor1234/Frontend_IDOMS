import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/api/api-error'

import { PasswordSection } from '../password-section'

/**
 * My Account ▸ Security ▸ Password — the tenant policy every credential page asks for (8+
 * characters with a letter and a digit), and the server's 422 under the field it is about.
 * `t` is the identity, so the assertions name the i18n KEY each message comes from.
 */
const h = vi.hoisted(() => ({
  postSensitive: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('sonner', () => ({
  toast: { error: h.toastError, success: h.toastSuccess },
}))
vi.mock('@/modules/platform/me/api/me-request', () => ({
  postSensitive: h.postSensitive,
}))

function renderSection() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PasswordSection />
    </QueryClientProvider>
  )
}

async function submitPasswords(current: string, next: string, confirm = next) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('common.currentPassword'), current)
  await user.type(screen.getByLabelText('password.newPassword'), next)
  await user.type(screen.getByLabelText('password.confirm'), confirm)
  await user.click(screen.getByRole('button', { name: 'password.submit' }))
}

beforeAll(() => {
  // Radix Checkbox measures itself; jsdom has no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('PasswordSection', () => {
  it('lists the rules under the new password as it is typed', async () => {
    renderSection()
    await userEvent.type(screen.getByLabelText('password.newPassword'), 'abc')

    expect(screen.getByText('authShared.rules.length')).toBeInTheDocument()
    expect(screen.getByText('authShared.rules.letter')).toBeInTheDocument()
    expect(screen.getByText('authShared.rules.digit')).toBeInTheDocument()
    expect(screen.getByText('authShared.strength.weak')).toBeInTheDocument()
  })

  it.each([
    ['fewer than 8 characters', 'abc1', 'authShared.errors.tooShort'],
    ['no digit', 'passwordonly', 'authShared.errors.letterAndDigit'],
    ['no letter', '12345678', 'authShared.errors.letterAndDigit'],
  ])(
    'refuses %s without calling the server',
    async (_what, next, messageKey) => {
      renderSection()
      await submitPasswords('Given123', next)

      expect(await screen.findByText(messageKey)).toBeInTheDocument()
      expect(h.postSensitive).not.toHaveBeenCalled()
    }
  )

  it('changes a password that meets the policy', async () => {
    h.postSensitive.mockResolvedValue({ revoked_sessions: 0 })
    renderSection()
    await submitPasswords('Given123', 'MyOwn4567')

    await waitFor(() =>
      expect(h.postSensitive).toHaveBeenCalledWith('/me/change-password', {
        current_password: 'Given123',
        new_password: 'MyOwn4567',
        revoke_other_sessions: true,
      })
    )
    expect(h.toastSuccess).toHaveBeenCalledWith('password.changed')
  })

  it("puts the server's refusal under the new password instead of a toast", async () => {
    const reason = 'Password must include at least one letter and one digit'
    h.postSensitive.mockRejectedValue(
      new ApiError(reason, 422, reason, 'validation_error')
    )
    renderSection()
    await submitPasswords('Given123', 'MyOwn4567')

    expect(await screen.findByText(reason)).toBeInTheDocument()
    expect(h.toastError).not.toHaveBeenCalled()
  })

  it('keeps a wrong current password in a toast, as before', async () => {
    h.postSensitive.mockRejectedValue(
      new ApiError('Current password is incorrect', 401)
    )
    renderSection()
    await submitPasswords('typo', 'MyOwn4567')

    await waitFor(() =>
      expect(h.toastError).toHaveBeenCalledWith(
        'common.wrongPassword'
      )
    )
  })
})
