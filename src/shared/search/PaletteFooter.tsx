import { ArrowUp, CornerDownLeft } from 'lucide-react'
import type * as React from 'react'
import { useTranslation } from 'react-i18next'

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="flex h-4 min-w-4 items-center justify-center rounded border bg-muted px-1">
      {children}
    </kbd>
  )
}

function Hint({ keys, label }: { keys: React.ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1">
      {keys}
      {label}
    </span>
  )
}

/** Desktop only — a phone has no keyboard to hint at. */
export function PaletteFooter({ onShortcuts }: { onShortcuts: () => void }) {
  const { t } = useTranslation()
  const enter = (
    <Key>
      <CornerDownLeft className="size-2.5" />
    </Key>
  )
  return (
    <div className="hidden items-center justify-between border-t px-3 py-2 text-muted-foreground text-xs sm:flex">
      <div className="flex items-center gap-3">
        <Hint
          keys={
            <>
              <Key>
                <ArrowUp className="size-2.5 rotate-180" />
              </Key>
              <Key>
                <ArrowUp className="size-2.5" />
              </Key>
            </>
          }
          label={t('search.hints.navigate')}
        />
        <Hint keys={enter} label={t('search.hints.open')} />
        <Hint keys={<Key>esc</Key>} label={t('search.hints.close')} />
      </div>
      <button
        type="button"
        onClick={onShortcuts}
        className="rounded px-1.5 py-0.5 hover:bg-accent hover:text-accent-foreground"
      >
        {t('search.hints.shortcuts')}
      </button>
    </div>
  )
}
