import * as React from 'react'

export type TranslationsLayoutMode = 'one' | 'all'

const STORAGE_KEY = 'business-sync:translations-layout-mode'

function readStored(): TranslationsLayoutMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw === 'all' ? 'all' : 'one'
  } catch {
    return 'one'
  }
}

/**
 * One/All-languages layout choice, persisted per browser (not per record) — a vendor who
 * prefers filling every language at once should not have to reselect it on the next form.
 *
 * Read/write both wrapped: private browsing and storage-blocked browsers throw on access, and
 * the card must still render correctly with no stored value.
 */
export function useTranslationsLayoutMode(): [
  TranslationsLayoutMode,
  (next: TranslationsLayoutMode) => void,
] {
  const [mode, setMode] = React.useState<TranslationsLayoutMode>(readStored)

  const set = React.useCallback((next: TranslationsLayoutMode) => {
    setMode(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Per-viewer convenience only — nothing downstream depends on the write succeeding.
    }
  }, [])

  return [mode, set]
}
