import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { OrgLanguage } from '@/core/types/auth'
import { useLanguageCatalogQuery } from '@/modules/platform/languages/api/queries'
import {
  ALL_CONTINENTS,
  CatalogFilterBar,
  type Show,
} from '@/modules/platform/languages/components/catalog-filter-bar'
import { CatalogLanguageList } from '@/modules/platform/languages/components/catalog-language-list'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Flag } from '@/shared/components/ui/flag'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { useGeoNames } from '@/shared/geo/geo-names'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  uiOptions: OrgLanguage[]
  busy: boolean
  onAdd: (code: string, uiFallback: string | null) => void
}

/**
 * Pick a language from the platform catalog.
 *
 * A CLOSED LIST, not a free-text code. `entity_translation.locale` is the join key for every
 * translated read, so left open one tenant's `ja`, another's `jp` and a third's `japanese`
 * would be three languages that no font stack, `Intl` formatter or fallback rule could reason
 * about. The catalog also carries the two facts a free-text code could never supply: the
 * endonym to render, and whether the apps ship an interface for it.
 *
 * This owns the filter STATE and the add itself; `CatalogFilterBar` renders the controls and
 * `CatalogLanguageList` the grouped results.
 */
export function AddLanguageDialog({
  open,
  onOpenChange,
  uiOptions,
  busy,
  onAdd,
}: Props) {
  const { t } = useTranslation()
  const geo = useGeoNames()
  const [query, setQuery] = useState('')
  const [continent, setContinent] = useState(ALL_CONTINENTS)
  const [show, setShow] = useState<Show>('all')
  const [picked, setPicked] = useState<string | null>(null)
  const [fallback, setFallback] = useState('en')

  // Only fetched while the dialog is open — a catalog that changes on deploy, not on tenant
  // action, so there is no reason to pay for them on page load.
  const { data, isLoading } = useLanguageCatalogQuery(open)
  const catalog = data?.languages ?? []

  /**
   * Everything the search and the "Show" filter allow, before the continent narrows it. The
   * chip counts are taken from HERE, not from the final results, so a chip reads as "how many
   * would I get if I clicked this" rather than always showing the total.
   */
  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog.filter((l) => {
      if (show === 'available' && l.added) return false
      if (show === 'ui' && !l.has_ui_bundle) return false
      if (show === 'content' && l.has_ui_bundle) return false
      if (!q) return true
      // Zone and continent are searchable too: typing "asia" is a coarser filter than the
      // chips and a natural thing to try.
      return [
        l.english_name,
        l.native_name,
        l.code,
        l.region,
        l.subregion,
        geo.region(l.region),
        geo.zone(l.subregion),
      ].some((field) => field.toLowerCase().includes(q))
    })
  }, [catalog, query, show, geo])

  /** Continents present in the catalog, in the order the server sent them. */
  const continents = useMemo(() => {
    const counts = new Map<string, number>()
    for (const l of catalog) counts.set(l.region, 0)
    for (const l of candidates)
      counts.set(l.region, (counts.get(l.region) ?? 0) + 1)
    return [...counts].map(([region, count]) => ({ region, count }))
  }, [catalog, candidates])

  const results = useMemo(
    () =>
      continent === ALL_CONTINENTS
        ? candidates
        : candidates.filter((l) => l.region === continent),
    [candidates, continent]
  )

  const selected = catalog.find((l) => l.code === picked)
  const filtered =
    query.trim() !== '' || continent !== ALL_CONTINENTS || show !== 'all'

  function clearFilters() {
    setQuery('')
    setContinent(ALL_CONTINENTS)
    setShow('all')
  }

  function close(next: boolean) {
    if (!next) {
      clearFilters()
      setPicked(null)
      setFallback('en')
    }
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-4 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {t('languages.add.title', 'Add a language')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'languages.add.description',
              'Your content gets a field in this language. It does not change the language of the app itself.'
            )}
          </DialogDescription>
        </DialogHeader>

        <CatalogFilterBar
          query={query}
          onQuery={setQuery}
          onSubmit={() => {
            const first = results.find((l) => !l.added)
            if (first) setPicked(first.code)
          }}
          continent={continent}
          onContinent={setContinent}
          continents={continents}
          totalCount={candidates.length}
          show={show}
          onShow={setShow}
        />

        <div className="-mx-1 max-h-80 min-h-40 flex-1 overflow-y-auto px-1">
          <CatalogLanguageList
            languages={results}
            loading={isLoading}
            picked={picked}
            onPick={setPicked}
            filtered={filtered}
            onClearFilters={clearFilters}
          />
        </div>

        {/* Shown only for a language with no interface bundle — the mixed-locale case this
            whole feature exists to make explicit, decided up front rather than discovered. */}
        {selected && !selected.has_ui_bundle && (
          <div className="space-y-2 rounded-md border bg-muted/40 p-3">
            <Label htmlFor="add-language-fallback" className="text-xs">
              {t('languages.add.fallbackLabel', 'Show the app itself in')}
            </Label>
            <Select value={fallback} onValueChange={setFallback}>
              <SelectTrigger
                id="add-language-fallback"
                className="h-8 w-full min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {uiOptions.map((o) => (
                  <SelectItem key={o.code} value={o.code}>
                    <span className="flex items-center gap-2">
                      <Flag
                        src={o.flag_url}
                        code={o.flag_code}
                        className="h-3 w-4.5"
                      />
                      <span lang={o.code}>{o.native_name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {t('languages.add.fallbackHint', {
                defaultValue:
                  'We do not translate the app into {{language}} yet, so menus and buttons will use this language instead.',
                language: selected.english_name,
              })}
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            disabled={!picked || busy}
            onClick={() =>
              picked && onAdd(picked, selected?.has_ui_bundle ? null : fallback)
            }
          >
            {t('languages.add.confirm', 'Add language')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
