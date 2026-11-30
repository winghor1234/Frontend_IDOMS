import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Key-echo, matching the app's own test convention (e.g. palette-keyboard.test.tsx).
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// `useImportLeaveGuard` is a thin mapping from {dirty, committing} onto `useLeaveGuard`'s
// {when, tone, title, description, confirmLabel} — that mapping is exactly what this test
// verifies, so `useLeaveGuard` itself is mocked rather than exercised end to end (the dialog and
// the router wiring already have their own tests, in `use-leave-guard.test.tsx`).
const useLeaveGuardMock = vi.fn()
vi.mock('@/shared/hooks/use-leave-guard', () => ({
  useLeaveGuard: (args: unknown) => useLeaveGuardMock(args),
}))

const { useImportLeaveGuard } = await import('../useImportLeaveGuard')

beforeEach(() => {
  useLeaveGuardMock.mockClear()
})

describe('useImportLeaveGuard', () => {
  it('is disarmed when neither dirty nor committing', () => {
    renderHook(() => useImportLeaveGuard({ dirty: false, committing: false }))
    expect(useLeaveGuardMock).toHaveBeenCalledWith(
      expect.objectContaining({ when: false })
    )
  })

  it('dirty (not committing): destructive tone, the plain import.leaveGuard.* copy', () => {
    renderHook(() => useImportLeaveGuard({ dirty: true, committing: false }))
    expect(useLeaveGuardMock).toHaveBeenCalledWith({
      when: true,
      tone: 'destructive',
      title: 'import.leaveGuard.title',
      description: 'import.leaveGuard.description',
      confirmLabel: 'import.leaveGuard.confirm',
    })
  })

  it('committing: warning tone, the import.leaveGuard.committing.* copy — even if not dirty', () => {
    renderHook(() => useImportLeaveGuard({ dirty: false, committing: true }))
    expect(useLeaveGuardMock).toHaveBeenCalledWith({
      when: true,
      tone: 'warning',
      title: 'import.leaveGuard.committing.title',
      description: 'import.leaveGuard.committing.description',
      confirmLabel: 'import.leaveGuard.committing.confirm',
    })
  })

  it('committing wins the tone/copy even when the review is also dirty', () => {
    renderHook(() => useImportLeaveGuard({ dirty: true, committing: true }))
    expect(useLeaveGuardMock).toHaveBeenCalledWith(
      expect.objectContaining({ when: true, tone: 'warning' })
    )
  })
})
