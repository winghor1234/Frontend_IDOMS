import * as React from 'react'
import { paletteStore } from './palette-store'

const EDITABLE_TAGS = /^(input|textarea|select)$/i

/**
 * Mounted ONCE (in `DashboardLayout`). ⌘K/Ctrl+K always toggles the palette — including
 * while typing elsewhere, matching every other app that uses this key. `/` and `?` are
 * secondary openers and back off the moment focus is already in an editable field, so they
 * never hijack a search box or a form input.
 */
export function usePaletteHotkey(onShortcutsHelp: () => void): void {
  const toggle = paletteStore((s) => s.togglePalette)

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // IME guard. Lao, Thai, Chinese and Vietnamese input methods all fire keydown
      // mid-composition — without this, typing e.g. Chinese into an unrelated field would
      // pop the palette open on a stray key. `event.repeat` skips held-key auto-repeat.
      if (event.isComposing || event.repeat) return

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        toggle()
        return
      }

      const target = document.activeElement as HTMLElement | null
      const typing =
        !!target &&
        (EDITABLE_TAGS.test(target.tagName) || target.isContentEditable)
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === '/') {
        event.preventDefault()
        paletteStore.getState().openPalette()
      } else if (event.key === '?') {
        event.preventDefault()
        onShortcutsHelp()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggle, onShortcutsHelp])
}
