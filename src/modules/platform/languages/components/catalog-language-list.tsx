import { Check, X } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import type { CatalogLanguage } from '@/modules/platform/languages/api/queries'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Flag } from '@/shared/components/ui/flag'
import { useGeoNames } from '@/shared/geo/geo-names'

interface Props {
  languages: CatalogLanguage[]
  loading: boolean
  picked: string | null
  onPick: (code: string) => void
  /** Whether any filter is narrowing the list — decides if the empty state offers a reset. */
  filtered: boolean
  onClearFilters: () => void
}

/** One heading plus the run of languages under it. */
interface Zone {
  subregion: string
  languages: CatalogLanguage[]
}

/**
 * The catalog as scannable groups.
 *
 * Several dozen entries in one flat scroll asked an owner to recognise scripts they cannot
 * read — a Lao owner hunting for Burmese had to scan past Bengali, Tamil, Sinhala and Nepali
 * in four alphabets. Zone headings turn that into "the ones near me" and "everything else".
 */
export function CatalogLanguageList({
  languages,
  loading,
  picked,
  onPick,
  filtered,
  onClearFilters,
}: Props) {
  const { t } = useTranslation()
  const geo = useGeoNames()

  /**
   * Consecutive runs, not a group-by. The server already sorts the catalog by continent then
   * zone, so a run break IS a heading — and filtering a sorted list keeps it sorted, which is
   * why nothing is sorted here.
   */
  const zones = useMemo(() => {
    const out: Zone[] = []
    for (const l of languages) {
      const last = out.at(-1)
      if (last && last.subregion === l.subregion) last.languages.push(l)
      else out.push({ subregion: l.subregion, languages: [l] })
    }
    return out
  }, [languages])

  if (loading)
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {t('common.loading', 'Loading…')}
      </p>
    )

  if (languages.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 py-8">
        <p className="text-center text-sm text-muted-foreground">
          {t('languages.add.noResults', 'No languages match these filters.')}
        </p>
        {filtered && (
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            <X className="size-3.5" />
            {t('languages.add.clearFilters', 'Clear filters')}
          </Button>
        )}
      </div>
    )

  return (
    <>
      {zones.map((zone) => (
        <section key={zone.subregion}>
          <h3 className="sticky top-0 z-10 flex items-center justify-between bg-background py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {geo.zone(zone.subregion)}
            <span className="tabular-nums">{zone.languages.length}</span>
          </h3>
          <ul className="space-y-1 pb-2">
            {zone.languages.map((l) => (
              <li key={l.code}>
                <button
                  type="button"
                  // `added` covers disabled rows too — the server refuses a duplicate and
                  // tells them to enable it instead, so offering it here would be a dead end.
                  disabled={l.added}
                  aria-pressed={picked === l.code}
                  onClick={() => onPick(l.code)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors',
                    l.added
                      ? 'cursor-not-allowed opacity-50'
                      : 'hover:bg-accent hover:text-accent-foreground',
                    picked === l.code && 'bg-accent text-accent-foreground'
                  )}
                >
                  <Flag
                    src={l.flag_url}
                    code={l.flag_code}
                    className="h-4 w-6"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    <span
                      lang={l.code}
                      dir={l.direction}
                      className="font-medium"
                    >
                      {l.native_name}
                    </span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {l.english_name}
                    </span>
                  </span>
                  {l.added ? (
                    <Badge
                      variant="outline"
                      className="shrink-0 px-1.5 py-0 text-[10px]"
                    >
                      {t('languages.add.already', 'Added')}
                    </Badge>
                  ) : !l.has_ui_bundle ? (
                    <Badge
                      variant="secondary"
                      className="shrink-0 px-1.5 py-0 text-[10px]"
                    >
                      {t('languages.add.contentOnly', 'Content only')}
                    </Badge>
                  ) : null}
                  {picked === l.code && <Check className="size-4 shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
