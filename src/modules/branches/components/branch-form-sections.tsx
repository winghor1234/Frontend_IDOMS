import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  type LucideIcon,
  MapPin,
  MinusCircle,
  Phone,
  Settings,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cn } from '@/core/utils/cn'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { PlacePicker } from '@/modules/geo/components/place-picker'
import { LocationPicker } from '@/modules/projects/components/location-picker'
import { FieldError } from '@/modules/users/components/user-form-sections'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import {
  type BranchDraft,
  type BranchProblem,
  initialOf,
  normalizeCode,
  placeLine,
} from '../model/branches.rules'
import { BRANCH_TYPES } from '../model/types'
import { BranchStatusChip, MainChip } from './branch-chips'

export type SetDraft = (patch: Partial<BranchDraft>) => void

const useK = () =>
  useTranslation(undefined, { keyPrefix: 'modules.branches.form' }).t

/** A form section card; `id` is the scroll target of the section nav. */
function SectionCard({
  id,
  icon: Icon,
  title,
  sub,
  active,
  children,
}: {
  id: string
  icon: LucideIcon
  title: string
  sub: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      className={cn(
        'scroll-mt-20 rounded-lg border bg-card',
        active && 'border-primary'
      )}
    >
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <span className="grid size-9 place-items-center rounded-lg bg-muted">
          <Icon aria-hidden className="size-4" />
        </span>
        <div>
          <h2 className="m-0 font-bold text-base">{title}</h2>
          <span className="text-muted-foreground text-xs">{sub}</span>
        </div>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  )
}

const Opt = () => (
  <span className="font-normal text-muted-foreground">
    {useK()('optional')}
  </span>
)

export function BasicSection({
  d,
  set,
  bad,
  takenBy,
  active,
}: {
  d: BranchDraft
  set: SetDraft
  bad: (p: BranchProblem) => boolean
  takenBy: string | null
  active: boolean
}) {
  const k = useK()
  const { t } = useTranslation()
  return (
    <SectionCard
      id="br-basic"
      icon={Building2}
      title={k('basic')}
      sub={k('basicSub')}
      active={active}
    >
      <Field label={`${k('name')} *`} htmlFor="br-name" full>
        <Input
          id="br-name"
          value={d.name}
          placeholder={k('namePh')}
          aria-invalid={bad('name')}
          onChange={(e) => set({ name: e.target.value })}
        />
      </Field>
      <FormGrid>
        <Field label={`${k('code')} *`} htmlFor="br-code">
          <Input
            id="br-code"
            className="font-mono"
            value={d.code}
            placeholder="BR-ODX"
            aria-invalid={bad('code') || Boolean(takenBy)}
            onChange={(e) => set({ code: normalizeCode(e.target.value) })}
          />
          <span className="text-muted-foreground text-xs">{k('codeHint')}</span>
          {takenBy && (
            <FieldError>{k('dupCode', { name: takenBy })}</FieldError>
          )}
        </Field>
        <Field label={k('type')} htmlFor="br-type">
          <SimpleSelect
            id="br-type"
            value={d.type}
            onChange={(type) => set({ type })}
            options={BRANCH_TYPES.map((v) => ({
              value: v,
              label: t(`modules.branches.type.${v}`),
            }))}
          />
        </Field>
      </FormGrid>
      <div className="space-y-1.5">
        <label htmlFor="br-area" className="font-semibold text-sm">
          {k('area')} <Opt />
        </label>
        <Input
          id="br-area"
          value={d.area}
          placeholder={k('areaPh')}
          onChange={(e) => set({ area: e.target.value })}
        />
      </div>
    </SectionCard>
  )
}

export function ContactSection({
  d,
  set,
  bad,
  active,
}: {
  d: BranchDraft
  set: SetDraft
  bad: (p: BranchProblem) => boolean
  active: boolean
}) {
  const k = useK()
  const placeMissing = (['province', 'district', 'village'] as const).filter(
    bad
  )

  function fillFromGps() {
    const fail = () => toast.error(k('gpsFail'))
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(
      (p) =>
        set({
          lat: p.coords.latitude.toFixed(6),
          lng: p.coords.longitude.toFixed(6),
        }),
      fail
    )
  }

  return (
    <SectionCard
      id="br-contact"
      icon={MapPin}
      title={k('contact')}
      sub={k('contactSub')}
      active={active}
    >
      <FormGrid>
        <Field label={k('phone')} htmlFor="br-phone">
          <Input
            id="br-phone"
            type="tel"
            className="tabular-nums"
            value={d.phone}
            placeholder="021 000 000"
            onChange={(e) => set({ phone: e.target.value })}
          />
        </Field>
        <Field label={k('email')} htmlFor="br-email">
          <Input
            id="br-email"
            type="email"
            value={d.email}
            placeholder="branch@example.com"
            aria-invalid={bad('email')}
            onChange={(e) => set({ email: e.target.value })}
          />
          {bad('email') && <FieldError>{k('badEmail')}</FieldError>}
        </Field>
      </FormGrid>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <PlacePicker value={d.place} onChange={(place) => set({ place })} />
      </div>
      {placeMissing.length > 0 && (
        <FieldError>
          {k('missing', {
            list: placeMissing.map((p) => k(`problem.${p}`)).join(', '),
          })}
        </FieldError>
      )}
      <Field label={k('address')} htmlFor="br-address" full>
        <Input
          id="br-address"
          value={d.address}
          placeholder={k('addressPh')}
          onChange={(e) => set({ address: e.target.value })}
        />
      </Field>
      <FormGrid>
        <Field label={k('lat')} htmlFor="br-lat">
          <Input
            id="br-lat"
            inputMode="decimal"
            className="tabular-nums"
            value={d.lat}
            placeholder="17.964833"
            aria-invalid={bad('coords')}
            onChange={(e) => set({ lat: e.target.value })}
          />
        </Field>
        <Field label={k('lng')} htmlFor="br-lng">
          <Input
            id="br-lng"
            inputMode="decimal"
            className="tabular-nums"
            value={d.lng}
            placeholder="102.642993"
            aria-invalid={bad('coords')}
            onChange={(e) => set({ lng: e.target.value })}
          />
        </Field>
      </FormGrid>
      {bad('coords') && <FieldError>{k('badCoords')}</FieldError>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={fillFromGps}>
          <MapPin className="mr-1 size-4" />
          {k('useGps')}
        </Button>
        <LocationPicker
          size="sm"
          lat={d.lat}
          lng={d.lng}
          onChange={(lat, lng) => set({ lat, lng })}
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => set({ lat: '', lng: '' })}
        >
          {k('clearPin')}
        </Button>
      </div>
    </SectionCard>
  )
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string
  label: string
  hint: string
  checked: boolean
  disabled?: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
      <label htmlFor={id}>
        <b className="block text-sm">{label}</b>
        <span className="text-muted-foreground text-xs">{hint}</span>
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  )
}

/** Edit only. The main branch stays on and stays main (another one must take over). */
export function StatusSection({
  d,
  set,
  wasMain,
  active,
}: {
  d: BranchDraft
  set: SetDraft
  wasMain: boolean
  active: boolean
}) {
  const k = useK()
  return (
    <SectionCard
      id="br-status"
      icon={Settings}
      title={k('status')}
      sub={k('statusSub')}
      active={active}
    >
      <SwitchRow
        id="br-active"
        label={k('active')}
        hint={k('activeHint')}
        checked={d.is_active || d.is_main}
        disabled={wasMain || d.is_main}
        onChange={(is_active) => set({ is_active })}
      />
      <SwitchRow
        id="br-intake"
        label={k('intake')}
        hint={k('intakeHint')}
        checked={d.accepts_intake}
        onChange={(accepts_intake) => set({ accepts_intake })}
      />
      <SwitchRow
        id="br-main"
        label={k('main')}
        hint={k(wasMain ? 'mainLocked' : 'mainHint')}
        checked={d.is_main}
        disabled={wasMain}
        onChange={(is_main) =>
          set(is_main ? { is_main, is_active: true } : { is_main })
        }
      />
    </SectionCard>
  )
}

/** How the branch will show in lists. */
export function PreviewCard({ d }: { d: BranchDraft }) {
  const k = useK()
  const { t } = useTranslation()
  return (
    <section className="space-y-2 rounded-lg border bg-card p-4">
      <h3 className="m-0 font-bold text-sm">{k('preview')}</h3>
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-muted font-bold text-lg">
          {initialOf(d.name)}
        </span>
        <span className="min-w-0">
          <b className="block truncate">{d.name || k('name')}</b>
          <span className="text-muted-foreground text-xs">
            <span className="font-mono">{d.code || 'CODE'}</span> ·{' '}
            {t(`modules.branches.type.${d.type}`)}
          </span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1">
        <BranchStatusChip active={d.is_active || d.is_main} />
        {d.is_main && <MainChip />}
      </div>
      <p className="m-0 flex items-center gap-2 text-sm">
        <MapPin aria-hidden className="size-4 text-muted-foreground" />
        {placeLine(d.place) || k('noPlace')}
      </p>
      <p className="m-0 flex items-center gap-2 text-sm">
        <Phone aria-hidden className="size-4 text-muted-foreground" />
        <span className="tabular-nums">{d.phone || '—'}</span>
      </p>
    </section>
  )
}

export interface SectionNavItem {
  key: string
  label: string
  changed: number
  missing: number
}

/** ພາກສ່ວນ: jump to a section; shows what changed or is missing in each. */
export function SectionNav({
  items,
  current,
  tried,
  onPick,
}: {
  items: SectionNavItem[]
  current: string
  tried: boolean
  onPick: (key: string) => void
}) {
  const k = useK()
  return (
    <nav
      aria-label={k('sections')}
      className="space-y-1 rounded-lg border bg-card p-4"
    >
      <h3 className="m-0 mb-2 font-bold text-sm">{k('sections')}</h3>
      {items.map((s) => {
        const Icon = s.missing
          ? tried
            ? AlertTriangle
            : MinusCircle
          : CheckCircle2
        return (
          <button
            key={s.key}
            type="button"
            aria-current={current === s.key}
            onClick={() => onPick(s.key)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted aria-[current=true]:bg-muted"
          >
            <Icon
              aria-hidden
              className={cn(
                'size-4',
                s.missing
                  ? tried
                    ? 'text-(--tone-bad)'
                    : 'text-muted-foreground'
                  : 'text-(--tone-ok)'
              )}
            />
            <span className="grow">{s.label}</span>
            <span className="text-muted-foreground text-xs">
              {s.changed
                ? k('changed', { n: s.changed })
                : s.missing
                  ? k('missingN', { n: s.missing })
                  : ''}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
