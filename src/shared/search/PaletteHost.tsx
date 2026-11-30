import * as React from 'react'
import { CommandPalette } from './CommandPalette'
import { KeyboardShortcutsDialog } from './KeyboardShortcutsDialog'
import { usePaletteHotkey } from './use-palette-hotkey'

/** Mounted ONCE by `DashboardLayout` — owns the hotkey listener, the palette dialog, and
 *  the shortcuts help dialog together so nothing else in the app has to know about the
 *  wiring between them. */
export function PaletteHost() {
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false)
  const openShortcuts = React.useCallback(() => setShortcutsOpen(true), [])

  usePaletteHotkey(openShortcuts)

  return (
    <>
      <CommandPalette onShortcuts={openShortcuts} />
      <KeyboardShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />
    </>
  )
}
