import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { MapPinned, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useDebounce } from '@/core/hooks/use-debounce'
import { cn } from '@/core/utils/cn'
import { SimpleSelect } from '@/modules/common/components/field'
import { KpiCard } from '@/modules/common/components/kpi-card'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { useGeoList, useGeoSummary } from '../api/queries'
import { GeoTable } from '../components/geo-table'
import { LevelSeg } from '../components/level-seg'
import { useGeoActions } from '../hooks/use-geo-actions'
import type { GeoListSearch, GeoSummary } from '../model/types'

const PAGE = 100
const ALL = 'all'

/** ພູມສາດ list (design `Geo` list): level tiles, one toolbar of filters, the area table. */
export function GeoPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  const search = useSearch({ from: '/_app/geo/' })
  const navigate = useNavigate({ from: '/geo/' })
  const setSearch = (patch: Partial<GeoListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const level = search.level ?? 'PROVINCE'
  const page = search.page ?? 0
  const q = useDebounce(search.q ?? '', 300)
  const summary = useGeoSummary().data
  const actions = useGeoActions()
  const list = useGeoList({
    level,
    q: q || undefined,
    status: search.status,
    use: search.use,
    limit: PAGE,
    offset: page * PAGE,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const levelName = k(`level.${level}`)
  const clear = () =>
    setSearch({ q: undefined, status: undefined, use: undefined })

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button asChild>
            <Link to="/geo/new" search={{ level }}>
              <Plus className="mr-2 size-4" />
              {k('add', { level: levelName })}
            </Link>
          </Button>
        }
      />

      <LevelTiles
        summary={summary}
        level={level}
        inactiveOn={search.status === 'inactive'}
        onPick={(patch) => setSearch(patch)}
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <LevelSeg
            label={k('levelGroup')}
            value={level}
            onChange={(l) => setSearch({ level: l })}
            counts={
              summary && {
                PROVINCE: summary.levels.PROVINCE.total,
                DISTRICT: summary.levels.DISTRICT.total,
                VILLAGE: summary.levels.VILLAGE.total,
              }
            }
          />
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('search')}
            />
          </div>
          <div className="w-36">
            <SimpleSelect
              value={search.status ?? ALL}
              onChange={(v) => setSearch({ status: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('status.all') },
                { value: 'active', label: k('status.active') },
                { value: 'inactive', label: k('status.inactive') },
              ]}
            />
          </div>
          <div className="w-36">
            <SimpleSelect
              value={search.use ?? ALL}
              onChange={(v) => setSearch({ use: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('use.all') },
                { value: 'used', label: k('use.used') },
                { value: 'unused', label: k('use.unused') },
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { n: total })}
          </span>
        </div>

        {rows.length > 0 && (
          <>
            <GeoTable
              level={level}
              rows={rows}
              onToggle={actions.toggle}
              onDelete={actions.askDelete}
            />
            <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-muted-foreground text-sm">
              <span>{k('shown', { n: rows.length })}</span>
              {total > PAGE && (
                <span className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page === 0}
                    onClick={() => setSearch({ page: page - 1 })}
                  >
                    ‹
                  </Button>
                  <span className="tabular-nums">
                    {page + 1} / {Math.ceil(total / PAGE)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={(page + 1) * PAGE >= total}
                    onClick={() => setSearch({ page: page + 1 })}
                  >
                    ›
                  </Button>
                </span>
              )}
            </div>
          </>
        )}

        {!rows.length && !list.isLoading && (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-lg bg-muted">
              <MapPinned aria-hidden className="size-5 text-muted-foreground" />
            </span>
            <h2 className="m-0 font-bold text-base">{k('empty')}</h2>
            <p className="m-0 text-muted-foreground text-sm">
              {k('emptyText', { level: levelName })}
            </p>
            <Button variant="outline" onClick={clear}>
              {k('clearFilters')}
            </Button>
          </div>
        )}
      </section>
      {actions.dialog}
    </div>
  )
}

/** The four clickable tiles: provinces, districts, villages, deactivated (→ villages). */
function LevelTiles({
  summary,
  level,
  inactiveOn,
  onPick,
}: {
  summary: GeoSummary | undefined
  level: string
  inactiveOn: boolean
  onPick: (patch: Partial<GeoListSearch>) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo.tiles' })
  const n = (v: number | undefined) => v ?? '—'
  const tiles = [
    {
      key: 'province',
      on: level === 'PROVINCE' && !inactiveOn,
      value: n(summary?.levels.PROVINCE.total),
      note: k('provinceNote', { n: summary?.levels.PROVINCE.active ?? 0 }),
      pick: { level: 'PROVINCE', status: undefined },
    },
    {
      key: 'district',
      on: level === 'DISTRICT' && !inactiveOn,
      value: n(summary?.levels.DISTRICT.total),
      note: k('districtNote', { n: summary?.levels.PROVINCE.total ?? 0 }),
      pick: { level: 'DISTRICT', status: undefined },
    },
    {
      key: 'village',
      on: level === 'VILLAGE' && !inactiveOn,
      value: n(summary?.levels.VILLAGE.total),
      note: k('villageNote'),
      pick: { level: 'VILLAGE', status: undefined },
    },
    {
      key: 'inactive',
      on: inactiveOn,
      value: n(summary?.inactive),
      note: k('inactiveNote'),
      pick: { level: 'VILLAGE', status: 'inactive' },
    },
  ] as const
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-pressed={t.on}
          onClick={() => onPick(t.pick)}
          className={cn(
            'rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
            t.on && 'ring-2 ring-primary'
          )}
        >
          <KpiCard
            highlight={t.on}
            label={k(t.key)}
            value={t.value}
            note={t.note}
            tone={t.key === 'inactive' ? 'warn' : 'accent'}
          />
        </button>
      ))}
    </div>
  )
}
