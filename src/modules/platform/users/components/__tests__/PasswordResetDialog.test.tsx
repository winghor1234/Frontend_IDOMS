import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PasswordResetIssuedResponse } from '../../api/types'
import { makeMember } from '../../model/__tests__/member-fixture'
import { PasswordResetDialog } from '../PasswordResetDialog'

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key} ${JSON.stringify(opts)}` : key,
  }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const LINK = 'https://app.example.org/reset-password?token=tok'

function show(
  result: PasswordResetIssuedResponse,
  member = makeMember()
): void {
  render(
    <PasswordResetDialog
      member={member}
      result={result}
      open
      onOpenChange={() => {}}
    />
  )
}

afterEach(cleanup)

describe('PasswordResetDialog', () => {
  it('shows no link when it went only to their inbox (`reset_url: null`)', () => {
    show({ reset_url: null, expires_in: 3600, emailed: true })

    expect(screen.getByText('users.signIn.reset.emailedTitle')).toBeTruthy()
    expect(
      screen.getByText('users.signIn.reset.emailOnly {"email":"noy@shop.la"}')
    ).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByText('users.passwordResetDialog.copy')).toBeNull()
    expect(screen.queryByText('users.passwordResetDialog.warning')).toBeNull()
  })

  it('shows the link, and says where it was also emailed', () => {
    show({ reset_url: LINK, expires_in: 3600, emailed: true })

    expect(screen.getByText('users.passwordResetDialog.title')).toBeTruthy()
    expect(
      screen.getByText(
        'users.passwordResetDialog.description {"email":"noy@shop.la"}'
      )
    ).toBeTruthy()
    expect(screen.getByRole('textbox')).toHaveProperty('value', LINK)
    expect(screen.getByText('users.passwordResetDialog.warning')).toBeTruthy()
  })

  it('for someone with no email, says the link is the only way to reach them', () => {
    show(
      { reset_url: LINK, expires_in: 3600, emailed: false },
      makeMember({ email: null })
    )

    expect(
      screen.getByText('users.signIn.reset.linkOnly {"name":"Noy"}')
    ).toBeTruthy()
    expect(screen.getByRole('textbox')).toHaveProperty('value', LINK)
  })
})
