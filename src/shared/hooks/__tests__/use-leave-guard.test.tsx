import type { ShouldBlockFn, UseBlockerOpts } from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LeaveGuardProvider } from '@/shared/components/feedback/leave-guard-provider'

// Key-echo, matching the app's own test convention (e.g. palette-keyboard.test.tsx) — the hook
// asks for `wizard.leaveGuard.*` / `common.cancel` by key, so assertions read the key back.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// The router itself is not under test here — only that `useLeaveGuard` hands it the right
// options and the right `shouldBlockFn`. Capturing the call lets a test invoke that function
// directly, exactly as the router would on a real navigation attempt.
const useBlockerMock = vi.fn()
vi.mock('@tanstack/react-router', () => ({
  useBlocker: (opts: unknown) => useBlockerMock(opts),
}))

// Imported AFTER the mocks above so the hook picks them up.
const { useLeaveGuard } = await import('../use-leave-guard')

const FAKE_ARGS = {
  current: {
    routeId: '/a',
    fullPath: '/a',
    pathname: '/a',
    params: {},
    search: {},
  },
  next: {
    routeId: '/b',
    fullPath: '/b',
    pathname: '/b',
    params: {},
    search: {},
  },
  action: 'PUSH',
} as unknown as Parameters<ShouldBlockFn>[0]

function lastBlockerOpts(): UseBlockerOpts {
  const call = useBlockerMock.mock.calls.at(-1)
  if (!call) throw new Error('useBlocker was never called')
  return call[0] as UseBlockerOpts
}

type HarnessProps = {
  when: boolean
  title?: string
  description?: string
  confirmLabel?: string
  ignore?: ShouldBlockFn
}

function Harness({
  when,
  title,
  description,
  confirmLabel,
  ignore,
}: HarnessProps) {
  useLeaveGuard({ when, title, description, confirmLabel, ignore })
  return null
}

beforeEach(() => {
  useBlockerMock.mockClear()
})

describe('useLeaveGuard', () => {
  it('tracks `when` onto disabled / enableBeforeUnload', () => {
    const { rerender } = render(
      <LeaveGuardProvider>
        <Harness when={false} />
      </LeaveGuardProvider>
    )
    expect(lastBlockerOpts()).toMatchObject({
      disabled: true,
      enableBeforeUnload: false,
    })

    rerender(
      <LeaveGuardProvider>
        <Harness when />
      </LeaveGuardProvider>
    )
    expect(lastBlockerOpts()).toMatchObject({
      disabled: false,
      enableBeforeUnload: true,
    })
  })

  it('opens the shared dialog and resolves "don\'t block" once the visitor confirms leaving', async () => {
    const user = userEvent.setup()
    render(
      <LeaveGuardProvider>
        <Harness
          when
          title="Leave without saving?"
          description="desc"
          confirmLabel="Leave"
        />
      </LeaveGuardProvider>
    )
    const { shouldBlockFn } = lastBlockerOpts()

    let resultPromise!: Promise<boolean>
    act(() => {
      resultPromise = Promise.resolve(shouldBlockFn(FAKE_ARGS))
    })

    // `getByRole` with a `name` filter matches the dialog's actual accessible name.
    screen.getByRole('alertdialog', { name: 'Leave without saving?' })
    expect(screen.getByText('desc')).not.toBeNull()

    await user.click(await screen.findByRole('button', { name: 'Leave' }))
    // shouldBlockFn returning false means "do not block" — navigation proceeds.
    expect(await resultPromise).toBe(false)
  })

  it('resolves "block" (stay) when the visitor cancels', async () => {
    const user = userEvent.setup()
    render(
      <LeaveGuardProvider>
        <Harness
          when
          title="Leave without saving?"
          description="desc"
          confirmLabel="Leave"
        />
      </LeaveGuardProvider>
    )
    const { shouldBlockFn } = lastBlockerOpts()

    let resultPromise!: Promise<boolean>
    act(() => {
      resultPromise = Promise.resolve(shouldBlockFn(FAKE_ARGS))
    })

    await screen.findByRole('alertdialog')
    await user.click(screen.getByRole('button', { name: 'common.cancel' }))
    expect(await resultPromise).toBe(true)
  })

  it('resolves "block" (stay) on Escape too', async () => {
    const user = userEvent.setup()
    render(
      <LeaveGuardProvider>
        <Harness
          when
          title="Leave without saving?"
          description="desc"
          confirmLabel="Leave"
        />
      </LeaveGuardProvider>
    )
    const { shouldBlockFn } = lastBlockerOpts()

    let resultPromise!: Promise<boolean>
    act(() => {
      resultPromise = Promise.resolve(shouldBlockFn(FAKE_ARGS))
    })

    await screen.findByRole('alertdialog')
    await user.keyboard('{Escape}')
    expect(await resultPromise).toBe(true)
  })

  it('falls back to the generic wizard.leaveGuard.* copy when no title/description is given', async () => {
    render(
      <LeaveGuardProvider>
        <Harness when />
      </LeaveGuardProvider>
    )
    const { shouldBlockFn } = lastBlockerOpts()
    act(() => {
      void shouldBlockFn(FAKE_ARGS)
    })
    await screen.findByRole('alertdialog', { name: 'wizard.leaveGuard.title' })
    expect(screen.getByText('wizard.leaveGuard.description')).not.toBeNull()
  })

  it('`ignore` short-circuits — the navigation proceeds and the dialog never shows', async () => {
    render(
      <LeaveGuardProvider>
        <Harness when ignore={() => true} />
      </LeaveGuardProvider>
    )
    const { shouldBlockFn } = lastBlockerOpts()
    const result = await shouldBlockFn(FAKE_ARGS)
    expect(result).toBe(false)
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('a second guard armed on the same navigation is auto-answered "stay" without a second dialog', async () => {
    render(
      <LeaveGuardProvider>
        <Harness when title="First" description="d1" confirmLabel="L1" />
        <Harness when title="Second" description="d2" confirmLabel="L2" />
      </LeaveGuardProvider>
    )
    const [firstOpts, secondOpts] = useBlockerMock.mock.calls.map(
      (call) => call[0] as UseBlockerOpts
    )

    let firstResult!: Promise<boolean>
    act(() => {
      firstResult = Promise.resolve(firstOpts.shouldBlockFn(FAKE_ARGS))
    })
    await screen.findByRole('alertdialog')

    const secondResult = await secondOpts.shouldBlockFn(FAKE_ARGS)
    expect(secondResult).toBe(true) // answered "stay" for a request nobody actually saw

    // Only the first dialog is showing — the second request never opened its own.
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    expect(screen.getByText('First')).not.toBeNull()

    // The first request is still genuinely pending — it settles independently.
    let settled = false
    firstResult.then(() => {
      settled = true
    })
    await Promise.resolve()
    expect(settled).toBe(false)
  })

  it('falls back to window.confirm when no LeaveGuardProvider is mounted', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(
      <Harness
        when
        title="Leave?"
        description="Body text"
        confirmLabel="Leave"
      />
    )
    const { shouldBlockFn } = lastBlockerOpts()

    const result = await shouldBlockFn(FAKE_ARGS)
    expect(confirmSpy).toHaveBeenCalledWith('Leave?\n\nBody text')
    expect(result).toBe(false) // window.confirm returned true (leave) => do not block
    confirmSpy.mockRestore()
  })

  it('resolves "block" (stay) if the guard unmounts while its prompt is pending', async () => {
    const { rerender } = render(
      <LeaveGuardProvider>
        <Harness when title="Leave?" description="Body" confirmLabel="Leave" />
      </LeaveGuardProvider>
    )
    const { shouldBlockFn } = lastBlockerOpts()

    let resultPromise!: Promise<boolean>
    act(() => {
      resultPromise = Promise.resolve(shouldBlockFn(FAKE_ARGS))
    })
    await screen.findByRole('alertdialog')

    // Remove the guard itself — the provider (and its pending prompt) stays mounted.
    act(() => {
      rerender(<LeaveGuardProvider>{null}</LeaveGuardProvider>)
    })

    expect(await resultPromise).toBe(true)
  })
})
