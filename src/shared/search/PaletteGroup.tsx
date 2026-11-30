import * as React from 'react'

import { CommandGroup } from '@/shared/components/ui/command'

import { PaletteRow, type PaletteRowHandlers } from './PaletteRow'
import type { PaletteItem } from './types'

/** Memoised for the same reason as `PaletteRow` — see the note there. */
export const PaletteGroup = React.memo(function PaletteGroup({
  heading,
  items,
  query,
  onSelect,
}: PaletteRowHandlers & {
  heading: string
  items: PaletteItem[]
  query: string
}) {
  if (items.length === 0) return null
  return (
    <CommandGroup heading={heading}>
      {items.map((item) => (
        <PaletteRow
          key={item.value}
          item={item}
          query={query}
          onSelect={onSelect}
        />
      ))}
    </CommandGroup>
  )
})
