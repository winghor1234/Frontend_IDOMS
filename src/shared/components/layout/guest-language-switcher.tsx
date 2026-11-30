import { useNavigate, useSearch } from '@tanstack/react-router'
import i18next from 'i18next'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { isSupportedLang, type SupportedLang } from '@/routes/__root'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Flag } from '@/shared/components/ui/flag'
import {
  UI_LANGUAGE_CHOICES,
  type UiLanguageChoice,
} from '@/shared/i18n/ui-language-choices'

/**
 * Auth-free language switcher for guest pages (login, password reset, etc.).
 *
 * Mirrors the topbar `LanguageSwitcher` but skips the `/me/preferences` call, which requires
 * authentication — and for the same reason offers every language the BUILD ships rather than
 * the ones an organization has switched on. There is no organization here yet.
 *
 * The choice is reflected in the URL `?lang=` (kept across navigations by `retainSearchParams`
 * on the root route), so it survives the redirect into the app after signing in.
 */
export function GuestLanguageSwitcher() {
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as { lang?: string }

  // Same rule as the topbar switcher: a `?lang=` the root route cannot serve (an old `th` link)
  // counts as absent.
  const urlLang = isSupportedLang(search.lang) ? search.lang : undefined
  const activeCode: SupportedLang =
    urlLang ?? ((i18next.language as SupportedLang) || 'en')
  const active = UI_LANGUAGE_CHOICES.find((c) => c.code === activeCode)

  function pick(choice: UiLanguageChoice) {
    navigate({
      to: '.',
      search: (prev) => ({ ...prev, lang: choice.code as SupportedLang }),
      replace: true,
    })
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
        >
          {/* Globe only until a flag resolves — it is what says "language" to someone who has
              not seen this control before. */}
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
        {UI_LANGUAGE_CHOICES.map((c) => (
          <DropdownMenuItem
            key={c.code}
            onClick={() => pick(c)}
            className="flex items-center gap-2.5"
          >
            <Flag src={c.flag_url} code={c.flag_code} className="h-3 w-4.5" />
            {/* Tell screen readers and font fallback which language the endonym is in. */}
            <span lang={c.code} className="flex-1">
              {c.native_name}
            </span>
            <span className="text-xs text-muted-foreground">
              {c.english_name}
            </span>
            {c.code === activeCode ? <Check className="h-3.5 w-3.5" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
