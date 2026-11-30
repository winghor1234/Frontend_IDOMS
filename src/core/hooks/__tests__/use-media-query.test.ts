import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useIsDesktop, useMediaQuery } from '../use-media-query'

/**
 * A `matchMedia` stand-in whose `matches` we can flip and whose listeners we can fire,
 * because jsdom's built-in one is static.
 */
function installMatchMedia(initialWidth: number) {
  const listeners = new Set<() => void>()
  let width = initialWidth

  const evaluate = (query: string) => {
    const min = /\(min-width:\s*(\d+)px\)/.exec(query)
    if (min) return width >= Number(min[1])
    const max = /\(max-width:\s*(\d+)px\)/.exec(query)
    if (max) return width <= Number(max[1])
    return false
  }

  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return evaluate(query)
      },
      media: query,
      addEventListener: (_: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    }))
  )

  return {
    setWidth(next: number) {
      width = next
      for (const cb of listeners) cb()
    },
    listenerCount: () => listeners.size,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useMediaQuery', () => {
  it('reports the correct value on the very first render', () => {
    installMatchMedia(1440)
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(true)
  })

  it('re-renders when the query starts matching', () => {
    const mm = installMatchMedia(900)
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(false)

    act(() => mm.setWidth(1440))
    expect(result.current).toBe(true)
  })

  it('re-renders when the query stops matching', () => {
    const mm = installMatchMedia(1440)
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(true)

    act(() => mm.setWidth(900))
    expect(result.current).toBe(false)
  })

  it('unsubscribes on unmount', () => {
    const mm = installMatchMedia(1440)
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(mm.listenerCount()).toBe(1)

    unmount()
    expect(mm.listenerCount()).toBe(0)
  })
})

describe('useIsDesktop', () => {
  /**
   * The activity page mounts a modal sheet on `!isDesktop`. A wrong value here is not
   * cosmetic — an open-but-invisible Radix sheet sets `pointer-events: none` on the body
   * and locks scroll, which froze the whole desktop page.
   */
  it('is false below the lg breakpoint and true at it', () => {
    const mm = installMatchMedia(1023)
    const { result } = renderHook(() => useIsDesktop())
    expect(result.current).toBe(false)

    act(() => mm.setWidth(1024))
    expect(result.current).toBe(true)
  })
})
