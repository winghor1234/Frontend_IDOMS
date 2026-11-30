import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { LoginPage } from '../login-page'

const h = vi.hoisted(() => ({
  mutate: vi.fn(),
  navigate: vi.fn(),
  remembered: null as string | null,
  apply: vi.fn(),
  biometric: [] as Array<{ identifier?: string }>,
}))

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => h.navigate,
}))
vi.mock('@/app/providers/query-provider', () => ({
  queryClient: { setQueryData: vi.fn() },
}))
vi.mock('@/core/api/api-client', () => ({
  apiClient: { get: vi.fn(async () => Promise.reject(new Error('offline'))) },
}))
vi.mock('@/core/auth/auth-hooks', () => ({
  useLogin: () => ({ mutate: h.mutate, isPending: false, isError: false }),
  useLoginMfa: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}))
vi.mock('@/core/auth/remembered-identifier', () => ({
  rememberedIdentifier: { read: () => h.remembered, apply: h.apply },
}))
vi.mock('@/modules/platform/auth/components/biometric-sign-in', () => ({
  BiometricSignIn: (props: { identifier?: string }) => {
    h.biometric.push(props)
    return null
  },
}))
vi.mock('@/modules/platform/me/api/preferences-queries', () => ({
  ME_PREFERENCES_KEY: ['me', 'preferences'],
}))

beforeAll(() => {
  // The "Keep me signed in" checkbox measures itself; jsdom ships no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  h.remembered = null
  h.biometric = []
})

/** Fill both fields from scratch — DEV builds pre-fill the demo login. */
async function signIn(identifier: string, password: string) {
  const user = userEvent.setup()
  const idField = screen.getByLabelText('login.identifier')
  await user.clear(idField)
  if (identifier) await user.type(idField, identifier)
  const pwField = screen.getByLabelText('login.password')
  await user.clear(pwField)
  await user.type(pwField, password)
  await user.click(screen.getByRole('button', { name: 'login.submit' }))
}

describe('LoginPage — one "username or email" box', () => {
  it('is a username field, not an email one', () => {
    render(<LoginPage />)
    const field = screen.getByLabelText('login.identifier')
    expect(field).toHaveAttribute('type', 'text')
    expect(field).toHaveAttribute('autocomplete', 'username')
    expect(field).toHaveAttribute('autocapitalize', 'none')
    expect(field).toHaveAttribute('spellcheck', 'false')
  })

  it('signs in with a username — something the old email check refused', async () => {
    render(<LoginPage />)
    await signIn('noy.k', 'Secret123')

    await waitFor(() => expect(h.mutate).toHaveBeenCalledTimes(1))
    const [body, callbacks] = h.mutate.mock.calls[0]
    expect(body).toEqual({
      identifier: 'noy.k',
      password: 'Secret123',
      remember_me: true,
    })

    // Only a confirmed sign-in is remembered for next time.
    expect(h.apply).not.toHaveBeenCalled()
    callbacks.onSuccess({ mfaRequired: false })
    expect(h.apply).toHaveBeenCalledWith('noy.k', true)
    await waitFor(() =>
      expect(h.navigate).toHaveBeenCalledWith({ to: '/dashboard' })
    )
  })

  it('asks for a username or email when the box is empty, and sends nothing', async () => {
    render(<LoginPage />)
    await signIn('', 'Secret123')

    expect(
      await screen.findByText('login.errors.identifierRequired')
    ).toBeInTheDocument()
    expect(h.mutate).not.toHaveBeenCalled()
  })

  it('opens pre-filled with the remembered username — the accept-invite hand-off', () => {
    h.remembered = 'noy.k'
    render(<LoginPage />)

    expect(screen.getByLabelText('login.identifier')).toHaveValue('noy.k')
    expect(screen.getByLabelText('login.password')).toHaveValue('')
  })

  it('hands the passkey button the typed ID as a hint, and nothing when it is empty', async () => {
    render(<LoginPage />)
    const user = userEvent.setup()
    const field = screen.getByLabelText('login.identifier')

    await user.clear(field)
    expect(h.biometric.at(-1)?.identifier).toBeUndefined()

    await user.type(field, 'noy.k ')
    expect(h.biometric.at(-1)?.identifier).toBe('noy.k')
  })
})
