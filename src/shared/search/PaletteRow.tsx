import { CornerDownLeft } from 'lucide-react'
import * as React from 'react'

import { resolveNavIcon } from '@/shared/components/layout/sidebar-icons'
import { CommandItem, CommandShortcut } from '@/shared/components/ui/command'

import { Highlight } from './highlight'
import type { PaletteItem } from './types'

export interface PaletteRowHandlers {
  onSelect: (item: PaletteItem) => void
}

/**
 * Memoised on purpose: `CommandPalette` re-renders on every arrow key (cmdk's `value` is
 * controlled there), and every row re-rendering per keystroke is a storm this feature must not
 * add. Nothing about the selected row reaches these props — selection styling keys off the
 * `data-selected` attribute cmdk writes to the DOM.
 *
 * Two lines: icon + label + ⏎ hint, then the `sublabel` (the sidebar section a page lives in).
 */
export const PaletteRow = React.memo(function PaletteRow({
  item,
  query,
  onSelect,
}: PaletteRowHandlers & { item: PaletteItem; query: string }) {
  const Icon = resolveNavIcon(item.icon)

  return (
    <CommandItem
      value={item.value}
      // `group` so the ⏎ hint can key off THIS item's own `data-selected`, set by cmdk — no
      // separate wrapper needed.
      className="group flex-col items-stretch gap-0.5 py-2"
      onSelect={() => onSelect(item)}
    >
      <div className="flex items-center gap-2">
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1 truncate text-sm">
          <Highlight text={item.label} query={query} />
        </div>
        <CommandShortcut className="flex shrink-0 items-center opacity-0 group-data-[selected=true]:opacity-100">
          <CornerDownLeft className="size-3" />
        </CommandShortcut>
      </div>
      {item.sublabel && (
        <div className="truncate pl-6 text-muted-foreground text-xs">
          <Highlight text={item.sublabel} query={query} />
        </div>
      )}
    </CommandItem>
  )
})
