import { useEffect } from 'react'

/** Every header text of a table, by column (a header spanning n columns counts n times). */
function headerTexts(table: HTMLTableElement): string[] {
  const row = table.tHead?.rows[0]
  if (!row) return []
  return [...row.cells].flatMap((th) =>
    Array<string>(th.colSpan || 1).fill(th.textContent?.trim() ?? '')
  )
}

function labelTable(table: HTMLTableElement) {
  const heads = headerTexts(table)
  if (!heads.length) return
  for (const body of [...table.tBodies, table.tFoot]) {
    for (const row of body?.rows ?? []) {
      let col = 0
      for (const cell of row.cells) {
        const label = heads[col] ?? ''
        if (cell.dataset.label !== label) cell.dataset.label = label
        col += cell.colSpan || 1
      }
    }
  }
}

/**
 * Design `R_*` (≤760px): tables turn into "column: value" cards, and CSS can only read the
 * column name from the cell itself. This copies each header text onto its cells as
 * `data-label`, for every table under the element with `id`, and again whenever they change.
 */
export function useTableLabels(id: string) {
  useEffect(() => {
    const root = document.getElementById(id)
    if (!root) return
    let frame = 0
    const run = () => {
      frame = 0
      for (const table of root.querySelectorAll('table')) labelTable(table)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run)
    }
    const observer = new MutationObserver(schedule)
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    })
    schedule()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [id])
}
