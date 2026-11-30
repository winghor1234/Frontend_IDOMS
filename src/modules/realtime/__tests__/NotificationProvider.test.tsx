import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotificationStreamProvider } from '../NotificationProvider'
import { useNotificationStore } from '../notification-store'
import { NotificationStreamError } from '../notification-stream'

/*
 * The provider is the one place that decides what a stream event does to the UI (record it, toast
 * it) and when a dead stream is worth reopening. The starter ships no event producers, so there is
 * no per-type behaviour to pin yet — these tests hold the parts that are real: the default toast,
 * the store push, the auth gate and the reconnect policy.
 */

type StreamEvent = { type: string; [key: string]: unknown }

const { toastInfo, auth, stream } = vi.hoisted(() => ({
  toastInfo: vi.fn(),
  auth: { isAuthenticated: true },
  stream: {
    /** How many times the provider has opened the stream. */
    opened: 0,
    signal: undefined as AbortSignal | undefined,
    /** The stream's `onEvent` / `onError`, captured on each connect. */
    deliver: (_event: StreamEvent): void => undefined,
    fail: (_err: unknown): void => undefined,
  },
}))

vi.mock('sonner', () => ({ toast: { info: toastInfo } }))
// Mocked rather than driven through `authStore.setState`: the real store is persisted, and the
// persist middleware wants a storage this test has no reason to stand up.
vi.mock('@/core/auth/auth-store', () => ({
  authStore: (select: (s: { isAuthenticated: boolean }) => unknown) =>
    select({ isAuthenticated: auth.isAuthenticated }),
}))
vi.mock('../notification-stream', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../notification-stream')>()),
  openNotificationStream: async ({
    onEvent,
    onError,
    signal,
  }: {
    onEvent: (event: StreamEvent) => void
    onError?: (err: unknown) => void
    signal?: AbortSignal
  }) => {
    stream.opened += 1
    stream.signal = signal
    stream.deliver = onEvent
    stream.fail = (err) => onError?.(err)
  },
}))

function mount() {
  return render(<NotificationStreamProvider>{null}</NotificationStreamProvider>)
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers()
  toastInfo.mockReset()
  auth.isAuthenticated = true
  stream.opened = 0
  stream.signal = undefined
  useNotificationStore.getState().clear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('NotificationStreamProvider — events', () => {
  it('records an event and toasts a bare "Update received"', () => {
    mount()
    act(() => stream.deliver({ type: 'SOMETHING' }))

    expect(toastInfo).toHaveBeenCalledWith('Update received', {
      description: undefined,
    })
    const { items, unreadCount } = useNotificationStore.getState()
    expect(unreadCount).toBe(1)
    expect(items[0]?.event).toEqual({ type: 'SOMETHING' })
  })

  it('opens no stream while signed out', () => {
    auth.isAuthenticated = false
    mount()
    expect(stream.opened).toBe(0)
  })
})

describe('NotificationStreamProvider — reconnecting', () => {
  it('reopens a dropped stream, backing off from 2s up to a 30s cap', () => {
    mount()
    expect(stream.opened).toBe(1)

    const waits = [2000, 4000, 8000, 16_000, 30_000, 30_000]
    waits.forEach((wait, i) => {
      act(() => stream.fail(new Error('dropped')))
      advance(wait - 1)
      expect(stream.opened).toBe(i + 1)
      advance(1)
      expect(stream.opened).toBe(i + 2)
    })
  })

  it('starts the backoff over once an event gets through', () => {
    mount()
    act(() => stream.fail(new Error('dropped')))
    advance(2000) // reconnect #2; the next wait would be 4s
    act(() => stream.fail(new Error('dropped')))
    advance(4000) // reconnect #3; the next wait would be 8s
    act(() => stream.deliver({ type: 'SOMETHING' }))

    act(() => stream.fail(new Error('dropped')))
    advance(2000)
    expect(stream.opened).toBe(4)
  })

  it('stops for good on a permanent rejection', () => {
    mount()
    act(() => stream.fail(new NotificationStreamError(403)))
    advance(60_000)
    expect(stream.opened).toBe(1)
  })

  it.each([429, 503])('keeps retrying after a %i', (status) => {
    mount()
    act(() => stream.fail(new NotificationStreamError(status)))
    advance(2000)
    expect(stream.opened).toBe(2)
  })

  it('aborts the stream and cancels a pending retry on unmount', () => {
    const { unmount } = mount()
    const { signal } = stream
    act(() => stream.fail(new Error('dropped')))

    unmount()

    expect(signal?.aborted).toBe(true)
    advance(60_000)
    expect(stream.opened).toBe(1)
  })

  it('ignores an error that lands after unmount', () => {
    const { unmount } = mount()
    unmount()

    act(() => stream.fail(new Error('late')))
    advance(60_000)
    expect(stream.opened).toBe(1)
  })
})
