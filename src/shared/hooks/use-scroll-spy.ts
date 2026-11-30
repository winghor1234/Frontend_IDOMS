import { useEffect, useRef, useState } from 'react'

/** Matches the `rootMargin` below — the band's top edge, in px from the viewport top. */
const BAND_TOP_OFFSET_PX = 96

/** Topmost wins; ties never have to break because `boundingClientRect.top` already orders them. */
function findTopmostVisible(
  entries: IntersectionObserverEntry[]
): IntersectionObserverEntry | null {
  const visible = entries.filter((e) => e.isIntersecting)
  if (visible.length === 0) return null
  return visible.reduce((a, b) =>
    a.boundingClientRect.top <= b.boundingClientRect.top ? a : b
  )
}

/**
 * Nothing entered the band on this crossing — most often the tail of the page (every section
 * has already scrolled past and none will ever intersect again), or a short section that
 * passed through the band entirely between two frames. A naive spy just leaves `activeId`
 * alone here, which is the bug: at the bottom of a long detail page the nav keeps highlighting
 * a section several screens up. Re-query every id's LIVE position instead (cheap — at most a
 * handful of sections) and fall back to the last one whose top has already cleared the band.
 * `ids` array order breaks an exact tie, which happens whenever a main- and aside-column
 * section start at the same height (`DetailLayout`'s split body).
 */
function findFallbackId(ids: string[], topOffsetPx: number): string | null {
  let fallback: string | null = null
  let fallbackTop = Number.NEGATIVE_INFINITY
  for (const id of ids) {
    const top = document.getElementById(id)?.getBoundingClientRect().top
    if (top === undefined || top > topOffsetPx) continue
    if (top >= fallbackTop) {
      fallback = id
      fallbackTop = top
    }
  }
  return fallback
}

/**
 * Tracks which of `ids` (each a DOM element id) currently sits in a band near the top of the
 * viewport, for a sticky side-nav's "current section" highlight.
 *
 * `notifyClick(id)` sets the id optimistically and suppresses the observer for a moment, so a
 * nav click's own smooth-scroll doesn't fight back with whatever section is mid-transit.
 *
 * `topOffsetPx` overrides the band's top edge for pages whose sticky header is taller than the
 * default (e.g. the menu detail workspace's `DetailStickyBar`). Defaults to 96.
 */
export function useScrollSpy(
  ids: string[],
  enabled: boolean,
  { topOffsetPx = BAND_TOP_OFFSET_PX }: { topOffsetPx?: number } = {}
) {
  const [activeId, setActiveId] = useState<string | null>(ids[0] ?? null)
  const suppressedUntilRef = useRef(0)
  const key = ids.join('|')

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` is `ids` serialized, below
  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === 'undefined') return
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < suppressedUntilRef.current) return
        const topMost = findTopmostVisible(entries)
        const next = topMost
          ? topMost.target.id
          : findFallbackId(ids, topOffsetPx)
        if (next) setActiveId(next)
      },
      // Biased toward the top of the viewport: a section counts as "current" once it has
      // cleared the sticky header, well before it has scrolled fully into view.
      { rootMargin: `-${topOffsetPx}px 0px -70% 0px`, threshold: 0 }
    )

    for (const el of elements) observer.observe(el)
    return () => observer.disconnect()
  }, [enabled, key, topOffsetPx])

  const notifyClick = (id: string) => {
    suppressedUntilRef.current = Date.now() + 700
    setActiveId(id)
  }

  return { activeId, notifyClick }
}
