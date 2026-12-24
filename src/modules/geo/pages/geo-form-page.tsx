import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ApiError } from '@/core/api/api-error'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { Field, FormGrid } from '@/modules/common/components/field'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import {
  useGeoArea,
  useGeoCheck,
  useGeoNextCode,
  useGeoOptions,
  useGeoWrite,
} from '../api/queries'
import { LevelSeg } from '../components/level-seg'
import { type OptionGroup, ParentSelect } from '../components/parent-select'
import {
  displayName,
  type GeoFormValues,
  missingFields,
  PARENT_LEVEL,
  previewFull,
} from '../model/geo.rules'
import type { GeoAreaDetail, GeoLevel, GeoOption } from '../model/types'

/** `/geo/new` — level and parent may come pre-filled from "add district" on a province. */
export function GeoCreatePage() {
  const search = useSearch({ from: '/_app/geo/new' })
  const parent = useGeoArea(search.parent ?? '')
  if (search.parent && !parent.data) return null
  return (
    <GeoForm
      key={`${search.level}-${search.parent}`}
      initial={{
        level: search.level ?? 'PROVINCE',
        parent_id: parent.data?.id ?? '',
        name_lo: '',
        name_en: '',
        code: '',
        is_active: true,
      }}
    />
  )
}

/** `/geo/$areaId/edit`. */
export function GeoEditPage() {
  const { areaId } = useParams({ from: '/_app/geo/$areaId/edit' })
  const { data: a } = useGeoArea(areaId)
  if (!a) return null
  return (
    <GeoForm
      key={a.id}
      area={a}
      initial={{
        level: a.level,
        parent_id: a.parent_id ?? '',
        name_lo: a.name_lo,
        name_en: a.name_en ?? '',
        code: a.code,
        is_active: a.is_active,
      }}
    />
  )
}

interface FormState extends GeoFormValues {
  is_active: boolean
}

const nameOf = (
  items: GeoOption[] | undefined,
  id: string | null | undefined
) => items?.find((o) => o.id === id)?.name_lo

/** Districts grouped under their province, in province order. */
const byProvince = (
  provinces: GeoOption[] = [],
  districts: GeoOption[] = []
): OptionGroup[] =>
  provinces
    .map((p) => ({
      key: p.id,
      label: p.name_lo,
      items: districts.filter((d) => d.parent_id === p.id),
    }))
    .filter((g) => g.items.length > 0)

/** Create / edit form (design `Geo` create): level, parent, names, code, active + preview. */
function GeoForm({
  initial,
  area,
}: {
  initial: FormState
  area?: GeoAreaDetail
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  const navigate = useNavigate()
  const write = useGeoWrite()
  const [f, setF] = useState(initial)
  const [tried, setTried] = useState(false)
  const provinces = useGeoOptions('PROVINCE')
  const districts = useGeoOptions('DISTRICT', undefined, f.level === 'VILLAGE')
  const editing = Boolean(area)
  // Projects / companies / branches point at it: moving it would silently move them too.
  const parentLocked = Boolean(
    area && area.usage.projects + area.usage.companies + area.usage.branches > 0
  )
  const check = useGeoCheck({
    level: f.level,
    parent_id: f.parent_id || undefined,
    name_lo: f.name_lo.trim() || undefined,
    exclude_id: area?.id,
  }).data
  const dupName = Boolean(f.name_lo.trim() && check?.name_taken)

  const set = (patch: Partial<FormState>) => setF((s) => ({ ...s, ...patch }))
  const missing = missingFields(f)
  const parentLevel = PARENT_LEVEL[f.level] as GeoLevel
  const problems = [
    ...missing.map((m) =>
      m === 'parent_id' ? k(`level.${parentLevel}`) : k(`form.field.${m}`)
    ),
    ...(dupName ? [k('form.dupNameShort')] : []),
  ]
  const parentPicked = f.level === 'PROVINCE' || Boolean(f.parent_id)
  const next = useGeoNextCode(f.level, f.parent_id, !editing && parentPicked)
  const code = editing ? f.code : (next.data?.code ?? '')
  const invalid = (field: (typeof missing)[number]) =>
    tried && missing.includes(field)

  const district =
    f.level === 'VILLAGE'
      ? districts.data?.find((d) => d.id === f.parent_id)
      : undefined
  const provinceName = nameOf(
    provinces.data,
    f.level === 'DISTRICT' ? f.parent_id : district?.parent_id
  )
  // Same shape as the server's full name: "ເມືອງ X, Province".
  const parentFull = [
    district && `${k('level.DISTRICT')} ${district.name_lo}`,
    provinceName,
  ]
    .filter(Boolean)
    .join(', ')
  const title = k(editing ? 'form.editTitle' : 'form.addTitle', {
    level: k(`level.${f.level}`),
  })
  const sampleLo = f.name_lo || k('form.sampleLo')

  function cancel() {
    if (area) navigate({ to: '/geo/$areaId', params: { areaId: area.id } })
    else navigate({ to: '/geo', search: { level: f.level } })
  }

  async function save() {
    setTried(true)
    if (problems.length) return
    const body = {
      parent_id: f.level === 'PROVINCE' ? null : f.parent_id,
      name_lo: f.name_lo.trim(),
      name_en: f.name_en.trim(),
      is_active: f.is_active,
    }
    try {
      const saved = area
        ? await write.mutateAsync({ kind: 'update', id: area.id, body })
        : await write.mutateAsync({
            kind: 'create',
            body: { ...body, level: f.level },
          })
      toast.success(
        k(area ? 'form.saved' : 'form.added', { name: body.name_lo })
      )
      if (saved) navigate({ to: '/geo/$areaId', params: { areaId: saved.id } })
    } catch (e) {
      // A clash that slipped past the live check (someone else saved first).
      const field =
        e instanceof ApiError && e.code === 'geo_conflict'
          ? e.meta?.field
          : undefined
      if (field === 'code') next.refetch()
      toast.error(
        field
          ? k(field === 'code' ? 'form.dupCode' : 'form.dupName')
          : errorText(e, t('modules.common.loadError'))
      )
    }
  }

  return (
    <div className="space-y-5 pb-24">
      <nav
        aria-label="breadcrumb"
        className="flex items-center gap-1 text-muted-foreground text-sm"
      >
        <Link
          to="/geo"
          search={{ level: f.level }}
          className="hover:text-foreground"
        >
          {k('nav')}
        </Link>
        <ChevronRight aria-hidden className="size-3.5" />
        <b className="text-foreground">{title}</b>
      </nav>
      <div>
        <h1 className="m-0 font-bold text-xl">{title}</h1>
        <p className="m-0 text-muted-foreground text-sm">
          {k('form.description')}
        </p>
      </div>

      {tried && problems.length > 0 && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('form.fix', { list: problems.join(', ') })}
        </Banner>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="space-y-4 rounded-lg border bg-card p-4">
          <div className="space-y-1.5">
            <p className="m-0 font-semibold text-sm">{k('form.level')}</p>
            <LevelSeg
              label={k('form.levelGroup')}
              value={f.level}
              disabled={editing}
              onChange={(level) => set({ level, parent_id: '' })}
            />
            {editing && (
              <p className="m-0 text-muted-foreground text-xs">
                {k('form.levelLocked')}
              </p>
            )}
          </div>

          {f.level !== 'PROVINCE' && (
            <Field
              label={`${k(`level.${parentLevel}`)} *`}
              htmlFor="geo-parent"
            >
              <ParentSelect
                id="geo-parent"
                value={f.parent_id}
                invalid={invalid('parent_id')}
                placeholder={k('form.pick', {
                  level: k(`level.${parentLevel}`),
                })}
                searchPlaceholder={k('form.searchParent', {
                  level: k(`level.${parentLevel}`),
                })}
                emptyText={k('form.noParent', {
                  level: k(`level.${parentLevel}`),
                })}
                lockedLabel={
                  parentLocked ? (area?.parent_name ?? '') : undefined
                }
                groups={
                  f.level === 'DISTRICT'
                    ? [{ key: 'provinces', items: provinces.data ?? [] }]
                    : byProvince(provinces.data, districts.data)
                }
                onChange={(id) => set({ parent_id: id })}
              />
              {parentLocked && (
                <p className="m-0 text-muted-foreground text-xs">
                  {k('form.parentLocked')}
                </p>
              )}
            </Field>
          )}

          <FormGrid>
            <Field label={`${k('form.nameLo')} *`} htmlFor="geo-name-lo">
              <Input
                id="geo-name-lo"
                value={f.name_lo}
                placeholder={k('form.nameLoHint')}
                aria-invalid={dupName || invalid('name_lo')}
                onChange={(e) => set({ name_lo: e.target.value })}
              />
              {dupName && <FieldError>{k('form.dupName')}</FieldError>}
            </Field>
            <Field label={`${k('form.nameEn')} *`} htmlFor="geo-name-en">
              <Input
                id="geo-name-en"
                value={f.name_en}
                placeholder="Champasak"
                aria-invalid={invalid('name_en')}
                onChange={(e) => set({ name_en: e.target.value })}
              />
            </Field>
            <Field label={k('form.code')} htmlFor="geo-code">
              <Input
                id="geo-code"
                className="bg-muted font-mono"
                value={code}
                readOnly
                placeholder={
                  parentPicked
                    ? ''
                    : k('form.pick', { level: k(`level.${parentLevel}`) })
                }
                aria-describedby="geo-code-hint"
              />
              <span
                id="geo-code-hint"
                className="text-muted-foreground text-xs"
              >
                {k(editing ? 'form.codeLocked' : 'form.codeAuto')}
              </span>
            </Field>
          </FormGrid>

          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
            <label htmlFor="geo-active">
              <b className="block text-sm">{k('form.active')}</b>
              <span className="text-muted-foreground text-xs">
                {k('form.activeHint')}
              </span>
            </label>
            <Switch
              id="geo-active"
              checked={f.is_active}
              onCheckedChange={(v) => set({ is_active: v })}
            />
          </div>
        </section>

        <aside
          className="h-fit space-y-1 rounded-lg border bg-card p-4"
          aria-live="polite"
        >
          <h3 className="m-0 mb-2 font-bold text-sm">{k('form.preview')}</h3>
          <p className="m-0 text-muted-foreground text-xs">
            {k('form.showsAs')}
          </p>
          <p className="m-0 mb-2 font-semibold text-lg">
            {displayName(sampleLo, f.name_en || k('form.sampleEn'))}
          </p>
          <p className="m-0 text-muted-foreground text-xs">
            {k('form.fullAddress')}
          </p>
          <p className="m-0 text-sm">{previewFull(sampleLo, parentFull)}</p>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-t bg-card px-6 py-3 md:left-(--sidebar-width)">
        <span className="flex items-center gap-2 text-sm">
          {problems.length ? (
            <AlertTriangle aria-hidden className="size-4 text-(--tone-warn)" />
          ) : (
            <CheckCircle2 aria-hidden className="size-4 text-(--tone-ok)" />
          )}
          {problems.length
            ? k('form.missing', { list: problems.join(', ') })
            : k('form.ready')}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={cancel}>
            {k('form.cancel')}
          </Button>
          <Button onClick={save} disabled={write.isPending}>
            {k(editing ? 'form.save' : 'form.create')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <span role="alert" className="text-(--tone-bad) text-xs">
      {children}
    </span>
  )
}
