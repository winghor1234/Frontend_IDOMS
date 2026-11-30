import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

/** Free-text search, "Just me", and the escape hatch out of whatever is filtered. */
export function ActivityToolbar({
  searchDraft,
  mine,
  hasActiveFilters,
  onSearchDraftChange,
  onSubmitSearch,
  onMineChange,
  onClearFilters,
}: {
  searchDraft: string
  mine: boolean
  hasActiveFilters: boolean
  onSearchDraftChange: (value: string) => void
  onSubmitSearch: (value: string) => void
  onMineChange: (next: boolean) => void
  onClearFilters: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[240px] flex-1">
        <Search
          className="-translate-y-1/2 absolute top-1/2 left-3 size-3.5 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={searchDraft}
          onChange={(e) => onSearchDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSubmitSearch(searchDraft)
          }}
          onBlur={() => onSubmitSearch(searchDraft)}
          placeholder={t('modules.activity.searchPlaceholder')}
          className="h-9 pl-9"
          aria-label={t('modules.activity.searchPlaceholder')}
        />
      </div>
      <Button
        variant={mine ? 'default' : 'outline'}
        size="sm"
        className="h-9"
        onClick={() => onMineChange(!mine)}
      >
        {t('modules.activity.filter.justMe')}
      </Button>
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-muted-foreground"
          onClick={onClearFilters}
        >
          {t('modules.activity.filter.clear')}
        </Button>
      )}
    </div>
  )
}
