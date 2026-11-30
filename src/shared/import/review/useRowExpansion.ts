import * as React from 'react'

export interface RowExpansion {
  expanded: ReadonlySet<number>
  toggle: (index: number) => void
  /** Open a row without closing it if it is already open — what "next issue" needs. */
  expand: (index: number) => void
  /**
   * Shift the set after the row at `index` is removed.
   *
   * Index-keyed expansion is only safe while the row set is fixed. A grid with a remove button has
   * to move the set with the rows, or deleting row 2 leaves rows 5 and 9 marked open while the
   * operator is now looking at what used to be 6 and 10.
   */
  removeAt: (index: number) => void
}

/**
 * Which rows are open, keyed by position in the file.
 *
 * A row's fields are mounted only while it is open, and RHF's default `shouldUnregister: false`
 * keeps their values alive across unmount — so collapsing a row does not throw away what was typed
 * in it. The whole virtualization strategy rests on that.
 */
export function useRowExpansion(): RowExpansion {
  const [expanded, setExpanded] = React.useState<ReadonlySet<number>>(
    () => new Set<number>()
  )

  const toggle = React.useCallback((index: number) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }, [])

  const expand = React.useCallback((index: number) => {
    setExpanded((current) =>
      current.has(index) ? current : new Set(current).add(index)
    )
  }, [])

  const removeAt = React.useCallback((index: number) => {
    setExpanded((current) => {
      const next = new Set<number>()
      for (const open of current) {
        if (open === index) continue
        next.add(open > index ? open - 1 : open)
      }
      return next
    })
  }, [])

  return { expanded, toggle, expand, removeAt }
}
