import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ForgotPasswordPage } from '../forgot-password-page'

const mutateAsync = vi.hoisted(() => vi.fn())

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  // Echo the options so the interpolation variable is part of what is asserted.
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
  }),
}))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('@/modules/platform/auth/api/mutations', () => ({
  useForgotPasswordMutation: () => ({ mutateAsync, isPending: false }),
}))

async function request(identifier: string) {
  const user = userEvent.setup()
  await user.type(
    screen.getByLabelText('forgotPassword.identifier'),
    identifier
  )
  await user.click(
    screen.getByRole('button', { name: 'forgotPassword.submit' })
  )
}

afterEach(() => {
  cleanup()
  mutateAsync.mockReset()
})

describe('ForgotPasswordPage — email, phone or username', () => {
  it('sends a phone number as it was typed — the server reads it', async () => {
    mutateAsync.mockResolvedValue(undefined)
    render(<ForgotPasswordPage />)
    await request('020 5555 1234')
    expect(mutateAsync).toHaveBeenCalledWith({ identifier: '020 5555 1234' })
  })

  it('takes a username (no "@") and sends it as `identifier`', async () => {
    mutateAsync.mockResolvedValue(undefined)
    render(<ForgotPasswordPage />)

    const field = screen.getByLabelText('forgotPassword.identifier')
    expect(field).toHaveAttribute('type', 'text')
    expect(field).toHaveAttribute('autocomplete', 'username')

    await request('  noy.k ')

    expect(mutateAsync).toHaveBeenCalledWith({ identifier: 'noy.k' })
    expect(
      await screen.findByText('forgotPassword.sentHint')
    ).toBeInTheDocument()
  })

  it('asks for something when the box is empty, and sends nothing', async () => {
    render(<ForgotPasswordPage />)
    await userEvent.click(
      screen.getByRole('button', { name: 'forgotPassword.submit' })
    )

    expect(
      await screen.findByText('forgotPassword.errors.required')
    ).toBeInTheDocument()
    expect(mutateAsync).not.toHaveBeenCalled()
  })

  /**
   * The note must not depend on the account: shown only to accounts without an email it
   * would tell a visitor which accounts exist. So it is on the form, and on the
   * confirmation whether the request succeeded or failed.
   */
  it('shows the no-email note on the form and on the confirmation, success or not', async () => {
    mutateAsync.mockRejectedValue(new Error('network down'))
    render(<ForgotPasswordPage />)
    expect(screen.getByText('forgotPassword.noEmailNote')).toBeInTheDocument()

    await request('somebody@shop.test')

    expect(
      await screen.findByText('forgotPassword.sentHint')
    ).toBeInTheDocument()
    expect(screen.getByText('forgotPassword.noEmailNote')).toBeInTheDocument()
  })
})
