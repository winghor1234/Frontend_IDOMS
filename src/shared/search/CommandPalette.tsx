import { useNavigate } from '@tanstack/react-router'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import {
  CommandDialog,
  CommandInput,
  CommandList,
} from '@/shared/components/ui/command'

import { PaletteFooter } from './PaletteFooter'
import { paletteStore } from './palette-store'
import { SearchResults } from './SearchResults'
import type { PaletteItem } from './types'
import { rememberRecent, usePaletteItems } from './use-palette-items'
import { usePaletteSelection } from './use-palette-selection'

export function CommandPalette({ onShortcuts }: { onShortcuts: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const open = paletteStore((s) => s.open)
  const initialQuery = paletteStore((s) => s.initialQuery)
  const closePalette = paletteStore((s) => s.closePalette)
  const openPalette = paletteStore((s) => s.openPalette)
  const handleOpenChange = React.useCallback(
    (next: boolean) => (next ? openPalette() : closePalette()),
    [openPalette, closePalette]
  )

  const [query, setQuery] = React.useState('')

  const items = usePaletteItems(query)
  const {
    selected,
    setSelected,
    reset: resetSelection,
  } = usePaletteSelection(items.allItems)

  React.useEffect(() => {
    if (open) {
      setQuery(initialQuery)
      resetSelection()
    }
  }, [open, initialQuery, resetSelection])

  const handleSelect = React.useCallback(
    (item: PaletteItem) => {
      rememberRecent(item)
      closePalette()
      // `href`, never `to`: a route from the nav config is a plain string, and `to` is typed
      // against the generated route tree. `href` is TanStack's SPA escape hatch for exactly
      // this.
      void navigate({ href: item.route })
    },
    [closePalette, navigate]
  )

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      shouldFilter={false}
      showCloseButton={false}
      value={selected}
      onValueChange={setSelected}
      title={t('search.title')}
      description={t('search.description')}
      // NOT `relative` — `dialog.tsx`'s own `DialogContent` is already `fixed` (unprefixed, so
      // it applies at every breakpoint); adding `relative` here would win that conflict in
      // `cn()`'s tailwind-merge (same `position` utility group) and silently downgrade the
      // desktop centered dialog to flow-relative — the `top-[50%] left-[50%] translate`
      // centering trick is meaningless without `fixed`. Overrides above `sm` must be
      // `sm:`-prefixed — see dialog.tsx's own note that `sm:max-w-lg` otherwise wins.
      className="top-0 left-0 h-[100dvh] max-w-full translate-x-0 translate-y-0 rounded-none sm:top-[50%] sm:left-[50%] sm:h-auto sm:max-w-2xl sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-lg"
    >
      <CommandInput
        placeholder={t('search.placeholder')}
        value={query}
        onValueChange={setQuery}
      />
      <CommandList className="max-h-[60vh]">
        <SearchResults state={items} onSelect={handleSelect} />
      </CommandList>
      <PaletteFooter onShortcuts={onShortcuts} />
    </CommandDialog>
  )
}
