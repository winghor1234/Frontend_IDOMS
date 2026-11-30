import { create } from 'zustand'

/**
 * Zustand rather than context, matching `authStore`/`branchStore`. The point is that any
 * component can open the palette without a provider in scope — a list page's empty state
 * can call `paletteStore.getState().openPalette(itsOwnQuery)` from an onClick with no hook,
 * no prop drilling, and no re-render of the tree that owns the dialog.
 *
 * NOT persisted: a palette that reopens itself after a reload is a bug, not a feature.
 */
interface PaletteState {
  open: boolean
  /** Seeds the input when something opens the palette pre-filled. */
  initialQuery: string
  openPalette: (initialQuery?: string) => void
  closePalette: () => void
  togglePalette: () => void
}

export const paletteStore = create<PaletteState>((set) => ({
  open: false,
  initialQuery: '',
  openPalette: (initialQuery = '') => set({ open: true, initialQuery }),
  closePalette: () => set({ open: false, initialQuery: '' }),
  togglePalette: () =>
    set((s) =>
      s.open
        ? { open: false, initialQuery: '' }
        : { open: true, initialQuery: '' }
    ),
}))
