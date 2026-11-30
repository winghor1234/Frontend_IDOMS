import { useTranslation } from 'react-i18next'

import { CommandGroup } from '@/shared/components/ui/command'
import { PaletteGroup } from './PaletteGroup'
import { PaletteRow } from './PaletteRow'
import { NoResults } from './PaletteStates'
import type { PaletteItem } from './types'
import type { UsePaletteItemsResult } from './use-palette-items'

/**
 * The results list body — everything `CommandList` renders: Recent (with its own Clear action,
 * so it is the one group that does not go through the plain-string-heading `PaletteGroup`), the
 * matching pages, the no-results block with its "Look in Trash" suggestion, and a sr-only live
 * region so a screen reader hears what changed without re-reading the whole list on every
 * keystroke.
 */
export function SearchResults({
  state,
  onSelect,
}: {
  state: UsePaletteItemsResult
  onSelect: (item: PaletteItem) => void
}) {
  const { t } = useTranslation()
  const {
    recentItems,
    navResults,
    suggestionItems,
    trimmed,
    showRecents,
    showNoResults,
    clearRecentItems,
  } = state

  const liveMessage = showRecents
    ? undefined
    : showNoResults
      ? t('search.a11y.noResults')
      : t('search.a11y.results', { count: navResults.length })

  return (
    <>
      {recentItems.length > 0 && (
        <CommandGroup
          heading={
            <div className="flex items-center justify-between">
              <span>{t('search.groups.recent')}</span>
              <button
                type="button"
                tabIndex={-1}
                className="cursor-pointer text-muted-foreground text-xs hover:text-foreground hover:underline"
                onClick={clearRecentItems}
              >
                {t('search.recents.clear')}
              </button>
            </div>
          }
        >
          {recentItems.map((item) => (
            <PaletteRow
              key={item.value}
              item={item}
              query=""
              onSelect={onSelect}
            />
          ))}
        </CommandGroup>
      )}
      <PaletteGroup
        heading={t('search.groups.navigation')}
        items={navResults}
        query={trimmed}
        onSelect={onSelect}
      />
      {showNoResults && <NoResults query={trimmed} />}
      <PaletteGroup
        heading={t('search.groups.suggestions')}
        items={suggestionItems}
        query=""
        onSelect={onSelect}
      />

      <div role="status" className="sr-only">
        {liveMessage}
      </div>
    </>
  )
}
