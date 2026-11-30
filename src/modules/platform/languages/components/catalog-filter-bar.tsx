import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Input } from '@/shared/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { useGeoNames } from '@/shared/geo/geo-names'

/** The four mutually exclusive views of the catalog offered by the "Show" filter. */
export type Show = 'all' | 'available' | 'ui' | 'content'

/** Sentinel for "no continent filter". Radix `ToggleGroup` needs a real value, not `null`. */
export const ALL_CONTINENTS = '__all__'

export interface ContinentCount {
  region: string
  count: number
}

interface Props {
  query: string
  onQuery: (value: string) => void
  /** Enter in the search box — picks the first selectable result. */
  onSubmit: () => void
  continent: string
  onContinent: (region: string) => void
  /** Continents present in the catalog, in the order the server sent them. */
  continents: ContinentCount[]
  /** How many languages survive the search and "Show" filter, before the continent narrows it. */
  totalCount: number
  show: Show
  onShow: (show: Show) => void
}

/**
 * Search, continent chips and the "Show" view for the add-language picker.
 *
 * TWO AXES, NOT FIVE CHECKBOXES. Continent is where a language is spoken; "Show" is what kind
 * of language it is — already added, or one the apps have an interface for. Folding the second
 * into a single-choice select instead of a row of toggles keeps the combinations legible: any
 * pair of these controls describes exactly one sensible list.
 *
 * THE CHIPS ARE DERIVED, NOT HARDCODED. Their counts also reflect the other two controls, so a
 * chip answers "how many would I get if I clicked this" rather than always showing the total.
 */
export function CatalogFilterBar({
  query,
  onQuery,
  onSubmit,
  continent,
  onContinent,
  continents,
  totalCount,
  show,
  onShow,
}: Props) {
  const { t } = useTranslation()
  const geo = useGeoNames()

  return (
    <>
      <div className="relative">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          // Typing a language name and pressing Enter is the fastest path through this dialog,
          // and it lands on exactly what the list shows first.
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            onSubmit()
          }}
          placeholder={t(
            'languages.add.search',
            'Search by name, code or region'
          )}
          className="pl-8"
          autoFocus
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={continent}
          // Radix clears a single-select group when the active item is clicked again; that
          // reads as "show everything" here, not as "show nothing".
          onValueChange={(v) => onContinent(v || ALL_CONTINENTS)}
          className="flex-wrap"
          aria-label={t('languages.add.continentFilter', 'Filter by continent')}
        >
          <ToggleGroupItem value={ALL_CONTINENTS} className="gap-1.5 px-2.5">
            {t('languages.add.allContinents', 'All')}
            <span className="text-muted-foreground tabular-nums">
              {totalCount}
            </span>
          </ToggleGroupItem>
          {continents.map(({ region, count }) => (
            <ToggleGroupItem
              key={region}
              value={region}
              className="gap-1.5 px-2.5"
            >
              {geo.region(region)}
              <span className="text-muted-foreground tabular-nums">
                {count}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <Select value={show} onValueChange={(v) => onShow(v as Show)}>
          <SelectTrigger
            size="sm"
            className="ml-auto w-auto min-w-0"
            aria-label={t('languages.add.showFilter', 'Show')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="all">
              {t('languages.add.showAll', 'All languages')}
            </SelectItem>
            <SelectItem value="available">
              {t('languages.add.showAvailable', 'Not added yet')}
            </SelectItem>
            <SelectItem value="ui">
              {t('languages.add.showUi', 'Translates the app too')}
            </SelectItem>
            <SelectItem value="content">
              {t('languages.add.showContent', 'Content only')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  )
}
