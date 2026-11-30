import { FilterX, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

/** Scope selected via the clickable stat cards above the table. */
export type RoleScope = 'all' | 'system' | 'custom' | 'active' | 'inactive'

export type RoleListFiltersProps = {
  search: string
  onSearchChange: (value: string) => void
  /** True when a search term or non-default scope is active. */
  hasActiveFilters: boolean
  onClearFilters: () => void
  total: number
}

/**
 * Search row beneath the clickable scope cards. Text search is the only control
 * here — type/status scoping lives in the `StatCard` filter row so the two never
 * duplicate each other.
 */
export function RoleListFilters({
  search,
  onSearchChange,
  hasActiveFilters,
  onClearFilters,
  total,
}: RoleListFiltersProps) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="-translate-y-1/2 absolute top-1/2 left-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('roles.list.filters.searchPlaceholder')}
          className="pl-9"
          aria-label={t('roles.list.filters.searchAria')}
        />
      </div>
      <div className="flex items-center gap-2">
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
          >
            <FilterX className="mr-1.5 h-3.5 w-3.5" />
            {t('roles.list.filters.clear')}
          </Button>
        )}
        <p className="text-muted-foreground text-xs sm:ml-auto">
          {t('roles.list.filters.results', { count: total })}
        </p>
      </div>
    </div>
  )
}
