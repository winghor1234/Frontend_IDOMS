import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

/**
 * ONE array drives both the shortcuts that fire (`use-palette-hotkey.ts`, `sidebar.tsx`)
 * and this help dialog, so a rebinding can never drift from its own documentation.
 */
export const SHORTCUTS = [
  { keys: ['⌘', 'K'], labelKey: 'search.shortcuts.openSearch' },
  { keys: ['/'], labelKey: 'search.shortcuts.openSearch' },
  { keys: ['⌘', 'B'], labelKey: 'search.shortcuts.toggleSidebar' },
  { keys: ['?'], labelKey: 'search.shortcuts.openShortcuts' },
] as const

/** cmdk's own keys — the palette binds nothing of its own beyond opening and closing. */
const PALETTE_SHORTCUTS: readonly {
  keys: readonly string[]
  labelKey: string
}[] = [
  { keys: ['↑', '↓'], labelKey: 'search.shortcuts.moveSelection' },
  { keys: ['↵'], labelKey: 'search.shortcuts.openResult' },
  { keys: ['esc'], labelKey: 'search.shortcuts.closeDialog' },
]

function ShortcutRow({
  keys,
  label,
}: {
  keys: readonly string[]
  label: string
}) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        {keys.map((k) => (
          <kbd
            key={k}
            className="flex h-5 min-w-5 items-center justify-center rounded border bg-muted px-1 font-mono text-[11px]"
          >
            {k}
          </kbd>
        ))}
      </span>
    </div>
  )
}

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('search.shortcuts.title')}</DialogTitle>
          <DialogDescription>
            {t('search.shortcuts.description')}
          </DialogDescription>
        </DialogHeader>
        <div>
          <p className="pb-1 font-medium text-muted-foreground text-xs uppercase tracking-wide">
            {t('search.shortcuts.sections.general')}
          </p>
          {SHORTCUTS.map((s) => (
            <ShortcutRow
              key={s.labelKey + s.keys.join()}
              keys={s.keys}
              label={t(s.labelKey)}
            />
          ))}
          <p className="pt-3 pb-1 font-medium text-muted-foreground text-xs uppercase tracking-wide">
            {t('search.shortcuts.sections.palette')}
          </p>
          {PALETTE_SHORTCUTS.map((s) => (
            <ShortcutRow
              key={s.labelKey + s.keys.join()}
              keys={s.keys}
              label={t(s.labelKey)}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
