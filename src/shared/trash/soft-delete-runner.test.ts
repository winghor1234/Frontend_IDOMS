import * as React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createSoftDeleteRunner,
  type SoftDeleteRunConfig,
} from './soft-delete-runner'

const { toastMock, restoreMock } = vi.hoisted(() => ({
  toastMock: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    dismiss: vi.fn(),
  }),
  restoreMock: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: toastMock }))
vi.mock('./client', () => ({ trashApi: { restore: restoreMock } }))

const t = ((key: string, values?: Record<string, unknown>) =>
  values ? `${key}:${JSON.stringify(values)}` : key) as unknown as Parameters<
  typeof createSoftDeleteRunner
>[0]['t']

function baseConfig(
  overrides: Partial<SoftDeleteRunConfig> = {}
): SoftDeleteRunConfig {
  return {
    resource: 'currencies',
    id: '1',
    recordName: 'Thai baht',
    resourceLabel: 'currency',
    deleteFn: vi.fn().mockResolvedValue(undefined),
    toastId: 'soft-delete:test',
    invalidate: vi.fn(),
    ...overrides,
  }
}

describe('createSoftDeleteRunner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('deletes, invalidates, and offers Undo when the caller can restore', async () => {
    const lastUndo = React.createRef<
      (() => Promise<void>) | null
    >() as React.RefObject<(() => Promise<void>) | null>
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    const config = baseConfig()

    await expect(runner.run(config)).resolves.toBe(true)

    expect(config.deleteFn).toHaveBeenCalledWith('1')
    expect(config.invalidate).toHaveBeenCalledTimes(1)
    expect(lastUndo.current).not.toBeNull()
    expect(toastMock).toHaveBeenCalledWith(
      'trash.undo.deleted:{"resource":"currency"}',
      expect.objectContaining({
        id: 'soft-delete:test',
        description: 'Thai baht',
        action: expect.objectContaining({ label: 'trash.undo.action' }),
      })
    )
  })

  it('offers no Undo action, and sets no pending undo, when the caller cannot restore', async () => {
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: false, lastUndo })

    await runner.run(baseConfig())

    expect(lastUndo.current).toBeNull()
    expect(toastMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ action: undefined })
    )
  })

  it('rolls back the optimistic splice and shows an error toast when delete fails, without arming Undo', async () => {
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    const rollback = vi.fn()
    const config = baseConfig({
      deleteFn: vi.fn().mockRejectedValue(new Error('network down')),
      splice: vi.fn(() => rollback),
    })

    await expect(runner.run(config)).resolves.toBe(false)

    expect(rollback).toHaveBeenCalledTimes(1)
    expect(config.invalidate).not.toHaveBeenCalled()
    expect(lastUndo.current).toBeNull()
    expect(toastMock.error).toHaveBeenCalledWith(
      expect.stringContaining('trash.undo.deleteFailed'),
      expect.objectContaining({
        id: 'soft-delete:test',
        description: 'network down',
      })
    )
  })

  it('tolerates a caller with nothing to splice', async () => {
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    const config = baseConfig({
      deleteFn: vi.fn().mockRejectedValue(new Error('boom')),
    })

    await expect(runner.run(config)).resolves.toBe(false)
    expect(toastMock.error).toHaveBeenCalled()
  })

  it('undo() restores through the default trash kernel, re-invalidates, and clears the pending action first', async () => {
    restoreMock.mockResolvedValue({
      data: { requested: 1, restored: 1, conflicts: [] },
    })
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    const config = baseConfig()
    await runner.run(config)
    expect(lastUndo.current).not.toBeNull()

    const undoPromise = runner.undo()
    // Cleared synchronously, before the restore call resolves — a second Cmd+Z (or a stale
    // toast click) during the await must be a no-op, not a double restore.
    expect(lastUndo.current).toBeNull()
    await undoPromise

    expect(restoreMock).toHaveBeenCalledWith('currencies', ['1'])
    expect(config.invalidate).toHaveBeenCalledTimes(2)
    expect(toastMock.success).toHaveBeenCalledWith(
      'trash.undo.restored:{"resource":"currency","name":"Thai baht"}'
    )
  })

  it('undo() is a no-op when nothing is pending', async () => {
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    await expect(runner.undo()).resolves.toBeUndefined()
    expect(restoreMock).not.toHaveBeenCalled()
  })

  it('undo() shows an error toast when the restore itself fails', async () => {
    restoreMock.mockRejectedValue(new Error('conflict'))
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    await runner.run(baseConfig())

    await runner.undo()

    expect(toastMock.error).toHaveBeenCalledWith(
      expect.stringContaining('trash.undo.restoreFailed'),
      expect.objectContaining({ description: 'conflict' })
    )
  })

  it('uses a caller-supplied restoreFn instead of the trash kernel default', async () => {
    const customRestore = vi.fn().mockResolvedValue(undefined)
    const lastUndo = { current: null } as React.RefObject<
      (() => Promise<void>) | null
    >
    const runner = createSoftDeleteRunner({ t, canRestore: true, lastUndo })
    await runner.run(baseConfig({ restoreFn: customRestore }))

    await runner.undo()

    expect(customRestore).toHaveBeenCalledWith('1')
    expect(restoreMock).not.toHaveBeenCalled()
  })
})
