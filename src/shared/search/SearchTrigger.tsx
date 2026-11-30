import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { paletteStore } from './palette-store'

/** The button that opens the palette — without this the whole feature is invisible. Styled
 *  as an input so it reads as "click here to search", with the `⌘K` hint teaching the
 *  shortcut on first sight. */
export function SearchTrigger() {
  const { t } = useTranslation()
  const openPalette = paletteStore((s) => s.openPalette)

  return (
    <>
      <Button
        variant="outline"
        onClick={() => openPalette()}
        aria-keyshortcuts="Meta+K Control+K"
        className="hidden w-56 justify-start gap-2 px-3 text-muted-foreground sm:flex lg:w-80"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 text-left font-normal">
          {t('search.triggerPlaceholder')}
        </span>
        <kbd className="hidden select-none rounded border bg-muted px-1.5 font-medium font-mono text-[10px] text-muted-foreground leading-5 md:inline-block">
          ⌘K
        </kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => openPalette()}
        aria-label={t('search.trigger')}
        aria-keyshortcuts="Meta+K Control+K"
        className="sm:hidden"
      >
        <Search className="size-4" />
      </Button>
    </>
  )
}
