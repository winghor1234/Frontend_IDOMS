import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PlatformMember } from '../../../api/types'
import { makeMember } from '../../../model/__tests__/member-fixture'
import { UserRowActions, type UserRowActionsHandlers } from '../UserRowActions'

/**
 * The ⋮ menu draws exactly what `signInActions` allows (its rules have their own test); these
 * cases prove the wiring — the right items appear, the reset is labelled for the member at
 * hand, and Set password reaches its handler.
 */

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

function handlers(): UserRowActionsHandlers {
  return {
    onOpenProfile: vi.fn(),
    onEdit: vi.fn(),
    onCopyEmail: vi.fn(),
    onCopyUsername: vi.fn(),
    onCopyId: vi.fn(),
    onCopyInviteLink: vi.fn(),
    onResendInvite: vi.fn(),
    onChangeRole: vi.fn(),
    onSetStatus: vi.fn(),
    onSuspend: vi.fn(),
    onResetMfa: vi.fn(),
    onSendPasswordReset: vi.fn(),
    onSetPassword: vi.fn(),
    onRemove: vi.fn(),
  }
}

async function openMenu(member: PlatformMember, h = handlers()) {
  render(
    <UserRowActions
      member={member}
      canManage
      isSelf={false}
      statusPending={false}
      {...h}
    />
  )
  const trigger = screen.getByRole('button', { name: 'users.rowActions.menu' })
  // Radix opens on pointerdown, not click.
  fireEvent.pointerDown(trigger, {
    button: 0,
    ctrlKey: false,
    pointerType: 'mouse',
  })
  fireEvent.click(trigger)
  const items = await screen.findAllByRole('menuitem')
  return { labels: items.map((el) => el.textContent), items, h }
}

afterEach(cleanup)

describe('UserRowActions', () => {
  it('offers both copies, the emailed reset and Set password for a managed member', async () => {
    const { labels } = await openMenu(makeMember())
    expect(labels).toEqual(
      expect.arrayContaining([
        'users.rowActions.copyEmail',
        'users.signIn.actions.copyUsername',
        'users.rowActions.sendPasswordReset',
        'users.signIn.actions.setPassword',
      ])
    )
    expect(labels).not.toContain('users.signIn.actions.copyResetLink')
  })

  it('turns the reset into "Copy reset link" and drops Copy email when there is no email', async () => {
    const { labels } = await openMenu(makeMember({ email: null }))
    expect(labels).toContain('users.signIn.actions.copyResetLink')
    expect(labels).not.toContain('users.rowActions.sendPasswordReset')
    expect(labels).not.toContain('users.rowActions.copyEmail')
  })

  it('offers no password or 2FA action for an account this admin does not manage', async () => {
    const { labels } = await openMenu(
      makeMember({ can_manage_credentials: false, mfa_enabled: true })
    )
    expect(labels).not.toContain('users.rowActions.sendPasswordReset')
    expect(labels).not.toContain('users.signIn.actions.setPassword')
    expect(labels).not.toContain('users.rowActions.resetMfa')
    // Their IDs can still be copied.
    expect(labels).toContain('users.signIn.actions.copyUsername')
  })

  it('offers only "Copy invite link" to a pending member with no email', async () => {
    const { labels } = await openMenu(
      makeMember({ accepted_at: null, email: null })
    )
    expect(labels).toContain('users.rowActions.copyInviteLink')
    expect(labels).not.toContain('users.rowActions.resendInvite')
    expect(labels).not.toContain('users.signIn.actions.setPassword')
  })

  it('sends Set password to its handler with the member', async () => {
    const member = makeMember()
    const { items, h } = await openMenu(member)
    const setPassword = items.find(
      (el) => el.textContent === 'users.signIn.actions.setPassword'
    )
    fireEvent.click(setPassword as HTMLElement)
    expect(h.onSetPassword).toHaveBeenCalledWith(member)
  })
})
