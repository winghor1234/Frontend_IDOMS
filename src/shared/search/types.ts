/**
 * What the ⌘K palette lists. Every result is normalised into a `PaletteItem` before rendering.
 *
 * The palette navigates: the pages the person can reach, the ones they opened lately, and a
 * "Look in Trash" suggestion when nothing matches. It searches no records — the backend has no
 * global search endpoint, so there is nothing to fetch. If one is added, this is the seam: give
 * it a `record` kind here, a hook beside `use-nav-results.ts`, and a group in `SearchResults`.
 */
export interface PaletteItem {
  /** `nav` — a page from the sidebar. `recent` — a page opened from the palette before.
   *  `command` — the palette's own suggestion ("Look in Trash"), neither of the above. */
  kind: 'nav' | 'recent' | 'command'
  /** The cmdk `CommandItem` value — must be globally unique across every rendered row. */
  value: string
  label: string
  sublabel: string | null
  /** lucide icon name, resolved via `resolveNavIcon`. */
  icon?: string
  route: string
}
