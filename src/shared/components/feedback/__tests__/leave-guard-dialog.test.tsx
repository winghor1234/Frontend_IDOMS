import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { LeaveGuardDialog } from '../leave-guard-dialog'

const BASE_PROPS = {
  tone: 'destructive' as const,
  title: 'Leave without importing?',
  description: "Your edits haven't been imported yet.",
  confirmLabel: 'Leave without importing',
  cancelLabel: 'Cancel',
}

describe('LeaveGuardDialog', () => {
  it('renders nothing when closed', () => {
    render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    )
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('exposes an accessible title and description, and hides the icon from screen readers', () => {
    render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    )
    // `getByRole` with a `name` filter matches the dialog's accessible name (title), the same
    // computation a screen reader would announce — not just a coincidental text match.
    const dialog = screen.getByRole('alertdialog', { name: BASE_PROPS.title })
    expect(screen.getByText(BASE_PROPS.description)).not.toBeNull()

    const icon = dialog.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon?.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('autofocuses Cancel — the safe action — when it opens', async () => {
    render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    )
    const cancel = await screen.findByRole('button', {
      name: BASE_PROPS.cancelLabel,
    })
    expect(document.activeElement).toBe(cancel)
  })

  it('clicking the destructive action calls onConfirm only, never onCancel', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
    await user.click(
      screen.getByRole('button', { name: BASE_PROPS.confirmLabel })
    )
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('clicking Cancel calls onCancel only', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
    await user.click(
      screen.getByRole('button', { name: BASE_PROPS.cancelLabel })
    )
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('Escape behaves like Cancel', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
    await screen.findByRole('alertdialog')
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('the destructive tone uses the destructive button styling; warning does not', () => {
    const { rerender } = render(
      <LeaveGuardDialog
        {...BASE_PROPS}
        open
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    )
    expect(
      screen.getByRole('button', { name: BASE_PROPS.confirmLabel }).className
    ).toContain('bg-destructive')

    rerender(
      <LeaveGuardDialog
        {...BASE_PROPS}
        tone="warning"
        open
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    )
    expect(
      screen.getByRole('button', { name: BASE_PROPS.confirmLabel }).className
    ).not.toContain('bg-destructive')
  })
})
