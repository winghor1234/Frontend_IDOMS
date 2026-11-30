import { useNavigate, useSearch } from '@tanstack/react-router'
import i18next from 'i18next'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { useEffect } from 'react'
import type { OrgLanguage } from '@/core/types/auth'
import {
  type MePreferences,
  useMePreferencesQuery,
  useUpdateMePreferencesMutation,
} from '@/modules/platform/me/api/preferences-queries'
import {
  isSupportedLang,
  SUPPORTED_LANGS,
  type SupportedLang,
} from '@/routes/__root'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Flag } from '@/shared/components/ui/flag'
import { useUiLanguages } from '@/shared/translations/use-org-languages'

/** `'en-US'` -> `'en'`, `'zh-Hans-CN'` -> `'zh'`. The tag is stored; the code drives i18next. */
function primary(tag: string): string {
  return tag.toLowerCase().split(/[-_]/)[0] ?? 'en'
}

/**
 * The interface language a stored preference maps to. A tag we no longer ship a bundle for (an
 * old `th-TH`) renders English, so the flag, the copy and the date formats all agree.
 */
function savedLang(tag: string | undefined): SupportedLang {
  const code = primary(tag ?? 'en-US')
  return isSupportedLang(code) ? code : 'en'
}

/**
 * A language this app can actually switch into. The narrowing matters: the root route types
 * `?lang=` as `SupportedLang`, so an unnarrowed `code` cannot be written to the URL at all.
 */
type UiChoice = OrgLanguage & { code: SupportedLang }

function shipsBundle(l: OrgLanguage): l is UiChoice {
  return (SUPPORTED_LANGS as readonly string[]).includes(l.code)
}

/**
 * Topbar language switcher.
 *
 * URL `?lang=` is the active source — the root route keeps it across page navigations via
 * `retainSearchParams`. When the URL has no `lang`, we fall back to the server-side
 * `/me/preferences.locale`. Picking a language writes to both URL and preferences so the
 * choice survives reloads and devices.
 *
 * THE LIST IS THE ORG'S, NOT A CONSTANT. It used to be a hardcoded seven, which meant the
 * Interface switch in Settings ▸ Language had nowhere to take effect. `uiLanguages()` reads
 * `/me`'s `ui_languages`, so an org that switches Lao off stops offering it here — and
 * every entry is guaranteed `has_ui_bundle`, because the server masks the flag before sending.
 *
 * FLAGS, NOT JUST ENDONYMS. Half of these are scripts a given admin cannot read; a flag is the
 * fastest thing to find in that list, and the active one on the trigger says which language is
 * on without opening the menu. `intl_tag` comes from the same server catalog as the flag, so
 * the BCP-47 tag written to preferences can never drift from the row it was picked from.
 */
export function LanguageSwitcher() {
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as { lang?: string }
  const query = useMePreferencesQuery()
  const update = useUpdateMePreferencesMutation()

  // Defensive filter on top of the server's masking: this app can only `changeLanguage` into a
  // bundle it actually ships, and rendering an option that would paint raw keys is worse than
  // omitting it.
  const languages = useUiLanguages().filter(shipsBundle)

  // The root route drops a `?lang=` it cannot serve (an old `th` link), but `strict: false` still
  // hands back the raw value. Treat it as absent, or it would shadow the saved preference.
  const urlLang = isSupportedLang(search.lang) ? search.lang : undefined

  const activeCode = urlLang ?? savedLang(query.data?.locale)
  const active = languages.find((l) => l.code === activeCode)

  useEffect(() => {
    if (urlLang) return
    if (!query.data) return
    const code = savedLang(query.data.locale)
    if (i18next.language !== code) void i18next.changeLanguage(code)
  }, [query.data, urlLang])

  function pick(choice: UiChoice) {
    navigate({
      to: '.',
      search: (prev) => ({ ...prev, lang: choice.code }),
      replace: true,
    })
    update.mutate({ locale: choice.intl_tag } satisfies Partial<MePreferences>)
    if (i18next.language !== choice.code) {
      void i18next.changeLanguage(choice.code)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-9 gap-1 px-2"
          aria-label="Change language"
          disabled={update.isPending}
        >
          {/* The globe is the fallback, not the default: it says "language" to someone who has
              never seen this control, and covers the frame before `/me` resolves. */}
          {active ? (
            <Flag
              src={active.flag_url}
              code={active.flag_code}
              className="h-3.5 w-5"
            />
          ) : (
            <Globe className="h-4 w-4" />
          )}
          <ChevronDown className="h-3 w-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {languages.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => pick(l)}
            className="flex items-center gap-2.5"
          >
            <Flag src={l.flag_url} code={l.flag_code} className="h-3 w-4.5" />
            {/* The endonym is not in the page's language, so screen readers and font fallback
                both need telling which language it actually is. */}
            <span lang={l.code} dir={l.direction} className="flex-1">
              {l.native_name}
            </span>
            <span className="text-xs text-muted-foreground">
              {l.english_name}
            </span>
            {l.code === activeCode ? <Check className="h-3.5 w-3.5" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
