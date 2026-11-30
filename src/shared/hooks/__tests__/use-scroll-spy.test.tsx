import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useScrollSpy } from '../use-scroll-spy'

type MockEntry = {
  isIntersecting: boolean
  target: { id: string }
  boundingClientRect: { top: number }
}

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = []
  callback: (entries: MockEntry[]) => void
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()

  constructor(callback: (entries: MockEntry[]) => void) {
    this.callback = callback
    MockIntersectionObserver.instances.push(this)
  }
}

/** Mounts one empty `<div id="...">` per entry, `getBoundingClientRect().top` stubbed to the
 * given value — the fallback path re-queries the DOM directly rather than trusting `entries`. */
function mountSections(tops: Record<string, number>) {
  for (const [id, top] of Object.entries(tops)) {
    const el = document.createElement('div')
    el.id = id
    el.getBoundingClientRect = () => ({ top }) as DOMRect
    document.body.appendChild(el)
  }
}

describe('useScrollSpy', () => {
  beforeEach(() => {
    MockIntersectionObserver.instances = []
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  it('picks the topmost section still intersecting the band', () => {
    mountSections({ a: 200, b: 50, c: 400 })
    const { result } = renderHook(() => useScrollSpy(['a', 'b', 'c'], true))
    const observer = MockIntersectionObserver.instances[0]

    act(() => {
      observer.callback([
        {
          isIntersecting: true,
          target: { id: 'a' },
          boundingClientRect: { top: 200 },
        },
        {
          isIntersecting: true,
          target: { id: 'b' },
          boundingClientRect: { top: 50 },
        },
      ])
    })

    expect(result.current.activeId).toBe('b')
  })

  it('falls back to the last section that has cleared the band when nothing intersects', () => {
    // Every section has already scrolled past the band — the page-bottom case the fallback
    // exists for. Without it the nav would freeze on whatever was active before.
    mountSections({ a: -800, b: -400, c: -50 })
    const { result } = renderHook(() => useScrollSpy(['a', 'b', 'c'], true))
    const observer = MockIntersectionObserver.instances[0]

    act(() => {
      observer.callback([])
    })

    expect(result.current.activeId).toBe('c')
  })

  it('fallback skips sections that have not reached the band yet', () => {
    mountSections({ a: -200, b: 300, c: 500 })
    const { result } = renderHook(() => useScrollSpy(['a', 'b', 'c'], true))
    const observer = MockIntersectionObserver.instances[0]

    act(() => {
      observer.callback([])
    })

    // b and c sit below the band (top > 96) — only a qualifies as "already passed".
    expect(result.current.activeId).toBe('a')
  })

  it('breaks an exact fallback tie by ids array order (last wins)', () => {
    // Two sections starting at the same height — the split main/aside columns can do this.
    mountSections({ a: -10, b: -10 })
    const { result } = renderHook(() => useScrollSpy(['a', 'b'], true))
    const observer = MockIntersectionObserver.instances[0]

    act(() => {
      observer.callback([])
    })

    expect(result.current.activeId).toBe('b')
  })

  it('honors a custom topOffsetPx for both rootMargin and the fallback band', () => {
    // b sits at 150px — past the default 96px band, but still inside a 160px one.
    mountSections({ a: -50, b: 150 })
    const { result } = renderHook(() =>
      useScrollSpy(['a', 'b'], true, { topOffsetPx: 160 })
    )
    const observer = MockIntersectionObserver.instances[0]

    act(() => {
      observer.callback([])
    })

    // Both a (-50) and b (150) have cleared a 160px band — b wins as the one closest to it.
    expect(result.current.activeId).toBe('b')
  })
})
