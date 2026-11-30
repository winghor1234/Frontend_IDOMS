import type { PaletteItem } from './types'

/**
 * Recently-opened palette results, persisted locally. Versioned key + try/catch read/write —
 * the exact shape of `sidebar-sections.ts`'s `readStored()`: private-mode and quota failures
 * must never break navigation.
 *
 * Deliberately client-side, no server endpoint: recents are per-device and have no server
 * truth, a server store would need a write on the single hottest interaction in the app (every
 * palette selection), and would leak one device's history to another — a real problem on a
 * shared machine.
 */
const STORAGE_KEY = 'nafri.search.recents.v1'
const MAX_RECENTS = 8

export interface RecentEntry {
  value: string
  label: string
  sublabel: string | null
  route: string
  icon?: string
  at: number
}

function readStored(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStored(entries: RecentEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // Private-mode / quota failures must not break navigation.
  }
}

export function readRecents(): RecentEntry[] {
  return readStored()
}

/** Dedupe on `route` — reopening a page moves it to the top instead of appending a duplicate. */
export function pushRecent(entry: Omit<RecentEntry, 'at'>): void {
  const existing = readStored().filter((r) => r.route !== entry.route)
  const next = [{ ...entry, at: Date.now() }, ...existing].slice(0, MAX_RECENTS)
  writeStored(next)
}

export function clearRecents(): void {
  writeStored([])
}

export function recentToPaletteItem(entry: RecentEntry): PaletteItem {
  return {
    kind: 'recent',
    value: `recent:${entry.value}`,
    label: entry.label,
    sublabel: entry.sublabel,
    icon: entry.icon,
    route: entry.route,
  }
}
