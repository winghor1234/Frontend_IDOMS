import { format } from 'date-fns'
import { Clock, Save } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { queryClient } from '@/app/providers/query-provider'
import { useTheme } from '@/app/providers/theme-provider'
import {
  DATE_FORMATS,
  DENSITIES,
  LANDING_ROUTES,
  type LandingRoute,
  ME_PREFERENCES_KEY,
  type MePreferences,
  type MePreferencesPatch,
  TIME_FORMATS,
  useMePreferencesQuery,
  useUpdateMePreferencesMutation,
} from '@/modules/platform/me/api/preferences-queries'
import { TimezoneCombobox } from '@/modules/platform/me/components/timezone-combobox'
import { isSupportedLang } from '@/routes/__root'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Switch } from '@/shared/components/ui/switch'

const LANGUAGES = [
  { tag: 'en', label: 'English' },
  { tag: 'lo', label: 'ລາວ (Lao)' },
] as const

const LANDING_LABELS: Record<LandingRoute, string> = {
  '/dashboard': 'Dashboard',
}

const NUMBER_LOCALES = [
  'en-US',
  'en-GB',
  'de-DE',
  'fr-FR',
  'lo-LA',
  'th-TH',
  'vi-VN',
  'zh-CN',
  'ja-JP',
  'ko-KR',
]

/** The five fields that are held in a draft and only persist on Save. */
type DraftFields = Pick<
  MePreferences,
  'timezone' | 'date_format' | 'time_format' | 'number_locale' | 'landing_route'
>

function pickDraft(p: MePreferences): DraftFields {
  return {
    timezone: p.timezone,
    date_format: p.date_format,
    time_format: p.time_format,
    number_locale: p.number_locale,
    landing_route: p.landing_route,
  }
}

function TierBadge({ tier }: { tier: 'now' | 'save' }) {
  return tier === 'now' ? (
    <Badge variant="secondary" size="sm">
      Applies now
    </Badge>
  ) : (
    <Badge variant="warning" size="sm">
      Needs save
    </Badge>
  )
}

function PrefRow({
  label,
  description,
  tier,
  htmlFor,
  control,
}: {
  label: string
  description: string
  tier: 'now' | 'save'
  htmlFor?: string
  control: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 max-w-xl space-y-1">
        <div className="flex items-center gap-2">
          <Label htmlFor={htmlFor} className="text-sm font-medium">
            {label}
          </Label>
          <TierBadge tier={tier} />
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  )
}

export function PreferencesSection() {
  const { i18n } = useTranslation()
  const { theme, setTheme } = useTheme()
  const { data: prefs, isLoading } = useMePreferencesQuery()
  const updatePrefs = useUpdateMePreferencesMutation()

  const [draft, setDraft] = useState<DraftFields | null>(null)

  // Seed the draft ONCE, from the first server payload. We deliberately do NOT
  // re-seed on later `prefs` changes: an applies-now PATCH (theme/density/…)
  // mutates the cached prefs object, and re-seeding here would wipe unsaved
  // edits to these fields. Dirtiness is derived by diffing against live prefs,
  // so a successful save (which updates prefs to match) clears it naturally.
  useEffect(() => {
    if (prefs && draft === null) setDraft(pickDraft(prefs))
  }, [prefs, draft])

  // A stable "today"/"now" so the date/time/number examples don't jitter.
  const sample = useMemo(() => new Date(), [])

  const dirtyKeys = useMemo(() => {
    if (!draft || !prefs) return [] as (keyof DraftFields)[]
    const server = pickDraft(prefs)
    return (Object.keys(draft) as (keyof DraftFields)[]).filter(
      (k) => draft[k] !== server[k]
    )
  }, [draft, prefs])

  if (isLoading || !prefs || !draft) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Loading preferences…
        </CardContent>
      </Card>
    )
  }

  /** Applies-now rows: optimistic PATCH with rollback. */
  async function applyNow(patch: MePreferencesPatch) {
    const previous = queryClient.getQueryData<MePreferences>(ME_PREFERENCES_KEY)
    if (previous) {
      queryClient.setQueryData<MePreferences>(ME_PREFERENCES_KEY, {
        ...previous,
        ...patch,
      })
    }
    try {
      await updatePrefs.mutateAsync(patch)
    } catch (e) {
      if (previous) queryClient.setQueryData(ME_PREFERENCES_KEY, previous)
      toast.error(e instanceof Error ? e.message : 'Could not save — reverted.')
    }
  }

  function setDraftField<K extends keyof DraftFields>(
    key: K,
    value: DraftFields[K]
  ) {
    setDraft((d) => (d ? { ...d, [key]: value } : d))
  }

  async function saveDraft() {
    if (dirtyKeys.length === 0) return
    const patch: MePreferencesPatch = {}
    for (const k of dirtyKeys) Object.assign(patch, { [k]: draft?.[k] })
    try {
      await updatePrefs.mutateAsync(patch)
      toast.success(
        `${dirtyKeys.length} preference${dirtyKeys.length === 1 ? '' : 's'} saved`
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save')
    }
  }

  // A saved tag we no longer ship a bundle for (an old `th-TH`) shows as English, which is what
  // the app is actually rendering.
  const savedLang = prefs.locale.split('-')[0]
  const currentLang = isSupportedLang(savedLang) ? savedLang : 'en'
  const numberLocaleOptions = Array.from(
    new Set([draft.number_locale, ...NUMBER_LOCALES])
  )

  return (
    <div className="space-y-4">
      {/* ── Applies now ─────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance &amp; language</CardTitle>
          <CardDescription>
            These take effect the moment you change them.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y p-0">
          <PrefRow
            label="Theme"
            description="Light, dark, or follow your system."
            tier="now"
            control={
              <Select
                value={theme}
                onValueChange={(v) =>
                  setTheme(v as 'light' | 'dark' | 'system')
                }
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            }
          />
          <PrefRow
            label="Language"
            description="Interface language across the app."
            tier="now"
            control={
              <Select
                value={currentLang}
                onValueChange={(v) => {
                  void i18n.changeLanguage(v)
                  void applyNow({ locale: v })
                }}
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.tag} value={l.tag}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
          <PrefRow
            label="Density"
            description="Comfortable spacing, or compact to fit more on screen."
            tier="now"
            control={
              <Select
                value={prefs.density}
                onValueChange={(v) =>
                  void applyNow({ density: v as MePreferences['density'] })
                }
              >
                <SelectTrigger className="w-48 capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DENSITIES.map((d) => (
                    <SelectItem key={d} value={d} className="capitalize">
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
          <PrefRow
            label="Reduce motion"
            description="Minimize animations and transitions."
            tier="now"
            htmlFor="pref-reduce-motion"
            control={
              <Switch
                id="pref-reduce-motion"
                checked={prefs.reduce_motion}
                onCheckedChange={(c) => void applyNow({ reduce_motion: c })}
              />
            }
          />
        </CardContent>
      </Card>

      {/* ── Needs save ──────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Regional formats</CardTitle>
            <CardDescription>
              How dates, times and numbers are shown. Saved together.
            </CardDescription>
          </div>
          <Button
            size="sm"
            disabled={dirtyKeys.length === 0 || updatePrefs.isPending}
            onClick={saveDraft}
          >
            <Save className="mr-2 h-4 w-4" />
            {updatePrefs.isPending
              ? 'Saving…'
              : dirtyKeys.length > 0
                ? `Save (${dirtyKeys.length})`
                : 'Saved'}
          </Button>
        </CardHeader>
        <CardContent className="divide-y p-0">
          <PrefRow
            label="Time zone"
            description="Used when showing dates and times. System default follows this device."
            tier="save"
            control={
              <TimezoneCombobox
                value={draft.timezone}
                onChange={(tz) => setDraftField('timezone', tz)}
              />
            }
          />
          <PrefRow
            label="Date format"
            description={`Example: ${format(sample, draft.date_format)}`}
            tier="save"
            control={
              <Select
                value={draft.date_format}
                onValueChange={(v) =>
                  setDraftField(
                    'date_format',
                    v as MePreferences['date_format']
                  )
                }
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATE_FORMATS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {format(sample, f)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
          <PrefRow
            label="Time format"
            description={`Example: ${format(sample, draft.time_format)}`}
            tier="save"
            control={
              <Select
                value={draft.time_format}
                onValueChange={(v) =>
                  setDraftField(
                    'time_format',
                    v as MePreferences['time_format']
                  )
                }
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_FORMATS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {format(sample, f)} (
                      {f === 'HH:mm' ? '24-hour' : '12-hour'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
          <PrefRow
            label="Number format"
            description={`Example: ${new Intl.NumberFormat(
              draft.number_locale
            ).format(1234567.89)}`}
            tier="save"
            control={
              <Select
                value={draft.number_locale}
                onValueChange={(v) => setDraftField('number_locale', v)}
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {numberLocaleOptions.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc} — {new Intl.NumberFormat(loc).format(1234567.89)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
          <PrefRow
            label="Landing page"
            description="Where you land right after signing in."
            tier="save"
            control={
              <Select
                value={draft.landing_route}
                onValueChange={(v) =>
                  setDraftField('landing_route', v as LandingRoute)
                }
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANDING_ROUTES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {LANDING_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        </CardContent>
      </Card>

      <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
        <Clock className="h-3.5 w-3.5" />
        Regional formats change how existing dates and numbers render across the
        app.
      </p>
    </div>
  )
}
