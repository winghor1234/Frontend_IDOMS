import * as React from 'react'
import type { PaletteItem } from './types'

export interface UsePaletteSelectionResult {
  selected: string
  setSelected: (value: string) => void
  /** Call when the palette opens — clears the selection so the first row is picked again. */
  reset: () => void
}

/**
 * The palette's controlled cmdk `value`, plus the one behaviour that keeps it pointed at
 * something real: falling back to the first rendered item when the current selection no longer
 * exists (a fresh keystroke changed the list — cmdk highlighting nothing means Enter silently
 * does nothing).
 */
export function usePaletteSelection(
  allItems: PaletteItem[]
): UsePaletteSelectionResult {
  const [selected, setSelected] = React.useState('')

  React.useEffect(() => {
    if (allItems.length === 0) {
      if (selected !== '') setSelected('')
      return
    }
    if (!allItems.some((i) => i.value === selected)) {
      setSelected(allItems[0].value)
    }
  }, [allItems, selected])

  const reset = React.useCallback(() => setSelected(''), [])

  return { selected, setSelected, reset }
}
