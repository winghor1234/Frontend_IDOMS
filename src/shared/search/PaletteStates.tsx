import { SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * A query matched no page — its own block, NOT cmdk's `CommandEmpty`: the permission-gated
 * "Look in Trash" row `use-palette-items.ts` appends is a real `CommandItem` elsewhere in the
 * list, and cmdk only auto-shows `CommandEmpty` when NOTHING is registered. The hint here is
 * plain text, not a row — there is nothing to navigate to for "check your spelling".
 */
export function NoResults({ query }: { query: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">
      <SearchX className="size-5 text-muted-foreground" />
      <p className="text-sm">{t('search.states.noResultsTitle', { query })}</p>
      <p className="mt-1 text-muted-foreground text-xs">
        {t('search.suggestions.spelling')}
      </p>
    </div>
  )
}
