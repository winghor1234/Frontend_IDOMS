import * as React from 'react'

/**
 * Jump to the next broken row, wrapping.
 *
 * The alternative is scrolling three hundred rows by hand, which is where people give up on bulk
 * import. `onTarget` opens the row; the scroll is deferred a frame because the row has to render
 * expanded before it can be scrolled to.
 *
 * The cursor is a ref, not state: advancing it must not re-render the grid.
 */
export function useNextIssue(
  verdicts: { ok: boolean }[],
  onTarget: (index: number) => void
): () => void {
  const cursor = React.useRef(-1)

  return React.useCallback(() => {
    const broken = verdicts
      .map((verdict, index) => (verdict.ok ? -1 : index))
      .filter((index) => index >= 0)
    if (broken.length === 0) return

    cursor.current = (cursor.current + 1) % broken.length
    const target = broken[cursor.current]
    if (target === undefined) return

    onTarget(target)
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-row-index="${target}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, [verdicts, onTarget])
}
