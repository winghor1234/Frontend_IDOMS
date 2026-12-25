import { Link, useNavigate, useParams } from '@tanstack/react-router'
import {
  Building2,
  ChevronRight,
  Info,
  Landmark,
  Map as MapIcon,
  MapPinned,
  Network,
  Pencil,
  Plus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { useGeoArea } from '../api/queries'
import { GeoStatusChip } from '../components/geo-status-chip'
import { useGeoActions } from '../hooks/use-geo-actions'
import { useUsageText } from '../hooks/use-usage-text'
import { CHILD_LEVEL, displayName } from '../model/geo.rules'
import type { GeoAreaDetail } from '../model/types'

/** One area (design `Geo` detail): trail, children, where it is used, how it displays. */
export function GeoDetailPage() {
  const { areaId } = useParams({ from: '/_app/geo/$areaId/' })
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  const navigate = useNavigate()
  const actions = useGeoActions((a) =>
    navigate({ to: '/geo', search: { level: a.level } })
  )
  const why = useUsageText()
  const { data: a, isLoading } = useGeoArea(areaId)

  if (!a)
    return isLoading ? null : (
      <p className="text-muted-foreground">{t('modules.common.loadError')}</p>
    )

  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/geo"
        listSearch={{ level: a.level }}
        listLabel={k('nav')}
        trail={a.trail.map((p) => (
          <span key={p.id} className="flex items-center gap-1">
            <Link
              to="/geo/$areaId"
              params={{ areaId: p.id }}
              className="hover:text-foreground"
            >
              {p.name_lo}
            </Link>
            <ChevronRight aria-hidden className="size-3.5" />
          </span>
        ))}
        current={a.name_lo}
        backLabel={k('back')}
        title={
          <>
            {a.name_lo}
            <span className="rounded-full border px-2 font-semibold text-xs">
              {k(`level.${a.level}`)}
            </span>
            <GeoStatusChip active={a.is_active} />
          </>
        }
        sub={
          <>
            {a.name_en} · <span className="font-mono">{a.code}</span>
          </>
        }
        actions={
          <>
            <Button
              variant="outline"
              disabled={actions.busy}
              onClick={() => actions.toggle(a)}
            >
              {k(a.is_active ? 'deactivate' : 'activate')}
            </Button>
            <Button
              variant="outline"
              className="border-destructive text-destructive hover:text-destructive"
              disabled={a.in_use || actions.busy}
              onClick={() => actions.askDelete(a)}
            >
              {k('delete')}
            </Button>
            <Button asChild>
              <Link to="/geo/$areaId/edit" params={{ areaId: a.id }}>
                <Pencil className="mr-2 size-4" />
                {k('edit')}
              </Link>
            </Button>
          </>
        }
      />

      {a.in_use && (
        <Banner tone="info" icon={Info}>
          {k('cantDelete', { why: why(a.usage) })}
        </Banner>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <ChildrenCard area={a} />
        <aside className="space-y-4">
          <section className="overflow-hidden rounded-lg border bg-card">
            <h3 className="m-0 border-b px-4 py-3 font-bold text-sm">
              {k('usageTitle')}
            </h3>
            <Link to="/projects" className="block hover:bg-muted/50">
              <UsageRow
                icon={Building2}
                label={k('projects')}
                n={a.usage.projects}
              />
            </Link>
            <UsageRow
              icon={Landmark}
              label={k('companies')}
              n={a.usage.companies}
            />
            <Link to="/branches" className="block hover:bg-muted/50">
              <UsageRow
                icon={Network}
                label={k('branches')}
                n={a.usage.branches}
              />
            </Link>
            <UsageRow
              icon={MapIcon}
              label={k('subAreas')}
              n={a.usage.children}
            />
          </section>
          <section className="rounded-lg border bg-card">
            <h3 className="m-0 border-b px-4 py-3 font-bold text-sm">
              {k('displayTitle')}
            </h3>
            <dl className="m-0 space-y-1 px-4 py-3 text-sm">
              <dt className="text-muted-foreground">{k('inPicker')}</dt>
              <dd className="m-0 mb-2">{displayName(a.name_lo, a.name_en)}</dd>
              <dt className="text-muted-foreground">{k('fullAddress')}</dt>
              <dd className="m-0 mb-2">{a.full_name}</dd>
              <dt className="text-muted-foreground">{k('updated')}</dt>
              <dd className="m-0">
                {dmy(a.updated_at)}
                {a.updated_by_name ? ` · ${a.updated_by_name}` : ''}
              </dd>
            </dl>
          </section>
        </aside>
      </div>
      {actions.dialog}
    </div>
  )
}

function UsageRow({
  icon: Icon,
  label,
  n,
}: {
  icon: typeof Building2
  label: string
  n: number
}) {
  return (
    <div className="flex items-center gap-2 border-b px-4 py-2.5 text-sm">
      <Icon aria-hidden className="size-4 text-muted-foreground" />
      <span className="grow">{label}</span>
      <b className="tabular-nums">{n}</b>
    </div>
  )
}

/** The areas one level down, with "add" pre-filled with this area as the parent. */
function ChildrenCard({ area: a }: { area: GeoAreaDetail }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  const next = CHILD_LEVEL[a.level]
  const nextName = next ? k(`level.${next}`) : ''
  return (
    <section className="h-fit rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="m-0 font-bold text-base">
          {next
            ? k('childrenTitle', {
                level: nextName,
                name: a.name_lo,
                n: a.children.length,
              })
            : k('subAreas')}
        </h2>
        {next && (
          <Button asChild size="sm" variant="outline">
            <Link to="/geo/new" search={{ level: next, parent: a.id }}>
              <Plus className="mr-1 size-4" />
              {k('add', { level: nextName })}
            </Link>
          </Button>
        )}
      </div>
      {a.children.map((c) => (
        <div
          key={c.id}
          className="flex items-center gap-3 border-b px-4 py-2.5 last:border-b-0"
        >
          <span className="min-w-0 grow">
            <Link
              to="/geo/$areaId"
              params={{ areaId: c.id }}
              className="font-semibold hover:underline"
            >
              {c.name_lo}
            </Link>
            <span className="block text-muted-foreground text-xs">
              {c.name_en ? `${c.name_en} · ` : ''}
              {c.code}
            </span>
          </span>
          <span className="text-muted-foreground text-sm">
            {k('usage.projects', { n: c.usage.projects })}
          </span>
          <GeoStatusChip active={c.is_active} />
        </div>
      ))}
      {!a.children.length && (
        <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-lg bg-muted">
            <MapPinned aria-hidden className="size-5 text-muted-foreground" />
          </span>
          <h2 className="m-0 font-bold text-base">
            {next ? k('noChildren', { level: nextName }) : k('leafTitle')}
          </h2>
          <p className="m-0 text-muted-foreground text-sm">
            {next ? k('noChildrenText', { level: nextName }) : k('leafText')}
          </p>
        </div>
      )}
    </section>
  )
}
