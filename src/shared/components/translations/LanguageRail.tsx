import { Search } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Flag } from '@/shared/components/ui/flag'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type {
  ContentLang,
  TranslationsItem,
  TranslationsPayload,
} from '@/shared/translations'
import { localeStatus, valueFor } from '@/shared/translations'
import { languageLabel, orgLanguage } from '@/shared/translations/org-languages'

interface Props {
  locales: ContentLang[]
  /** The language the record's own fields are written in. Always rendered first. */
  base: ContentLang
  /** Which locale is active — meaningful for `variant="select"` only. */
  value?: ContentLang
  item: TranslationsItem
  draft: TranslationsPayload
  /** Bare column names, for computing each row's completion. */
  fields: readonly string[]
  onSelect: (locale: ContentLang) => void
  variant: 'select' | 'jump'
  className?: string
}

/** Below this many languages, a search box would just be one more thing to click past. */
const SEARCH_THRESHOLD = 8

/**
 * Replaces `LanguageButtonRow`'s horizontal tab strip, which wrapped to several rows once an
 * org enabled more than a handful of languages (the catalog carries ~47) and pushed the editor
 * itself off-screen. A vertical rail has room to grow: it stays one column at 3 languages or
 * 30, and a search box appears once scanning the list stops being instant.
 *
 * Two different semantics depending on the parent's layout mode, same split as before:
 *
 * `variant="select"` IS a tab strip: exactly one row is "active", clicking another SWITCHES
 * the panel showing beside it. Base is a real, clickable row (it switches to the record's own
 * fields, rendered by the parent as `baseSlot`).
 *
 * `variant="jump"` scrolls a stacked list into view rather than switching a panel, so nothing
 * is ever "active" — clicking scrolls; Base is a muted, non-interactive legend row, since it
 * has no panel of its own to jump to in this mode.
 *
 * Below `sm` neither list fits a phone comfortably, so both variants fall back to a `Select`.
 */
export function LanguageRail({
  locales,
  base,
  value,
  item,
  draft,
  fields,
  onSelect,
  variant,
  className,
}: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = React.useState('')
  const ordered = React.useMemo(
    () => [base, ...locales.filter((l) => l !== base)],
    [base, locales]
  )
  const others = React.useMemo(
    () => locales.filter((l) => l !== base),
    [base, locales]
  )

  const matches = (locale: ContentLang, needle: string): boolean => {
    if (!needle) return true
    const entry = orgLanguage(locale)
    const haystack = [entry?.native_name, entry?.english_name, locale]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(needle.toLowerCase())
  }

  const filteredOthers = others.filter((l) => matches(l, query))
  const showSearch = others.length > SEARCH_THRESHOLD

  const flag = (locale: ContentLang) => {
    const entry = orgLanguage(locale)
    if (!entry) return null
    return (
      <Flag src={entry.flag_url} code={entry.flag_code} className="h-3 w-4.5" />
    )
  }

  const statusBadge = (locale: ContentLang) => {
    const status = localeStatus(item, draft, locale, fields)
    const filled = fields.filter(
      (f) => valueFor(item, draft, locale, f).trim() !== ''
    ).length
    return (
      <Badge
        variant={
          status === 'complete'
            ? 'success'
            : status === 'partial'
              ? 'warning'
              : 'outline'
        }
        size="sm"
        className="tabular-nums"
      >
        {filled}/{fields.length}
      </Badge>
    )
  }

  const baseRow =
    variant === 'select' ? (
      <button
        type="button"
        onClick={() => onSelect(base)}
        aria-current={value === base}
        className={cn(
          'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent',
          value === base && 'bg-accent font-medium'
        )}
      >
        {flag(base)}
        <span className="min-w-0 flex-1 truncate" lang={base}>
          {languageLabel(base)}
        </span>
        <Badge variant="secondary" size="sm">
          {t('translations.base', 'Base')}
        </Badge>
      </button>
    ) : (
      <div className="flex w-full items-center gap-2 rounded-md border border-dashed px-2.5 py-2 text-sm text-muted-foreground">
        {flag(base)}
        <span className="min-w-0 flex-1 truncate" lang={base}>
          {languageLabel(base)}
        </span>
        <Badge variant="secondary" size="sm">
          {t('translations.base', 'Base')}
        </Badge>
      </div>
    )

  return (
    <div className={cn('space-y-2', className)}>
      {/* Rail from sm up. */}
      <div className="hidden sm:block sm:space-y-2">
        {showSearch ? (
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                'translations.searchLanguages',
                'Search languages…'
              )}
              className="h-8 pl-7 text-sm"
            />
          </div>
        ) : null}
        {baseRow}
        <nav
          aria-label={t('translations.jumpTo', 'Jump to language')}
          className="max-h-72 space-y-1 overflow-y-auto sm:max-h-[24rem]"
        >
          {filteredOthers.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-muted-foreground">
              {t(
                'translations.noLanguageMatches',
                'No languages match your search.'
              )}
            </p>
          ) : (
            filteredOthers.map((locale) => (
              <button
                key={locale}
                type="button"
                onClick={() => onSelect(locale)}
                aria-current={variant === 'select' && value === locale}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent',
                  variant === 'select' &&
                    value === locale &&
                    'bg-accent font-medium'
                )}
              >
                {flag(locale)}
                <span className="min-w-0 flex-1 truncate" lang={locale}>
                  {languageLabel(locale)}
                </span>
                {statusBadge(locale)}
              </button>
            ))
          )}
        </nav>
      </div>

      {/* Select below sm. */}
      <div className="sm:hidden">
        <Label
          htmlFor="locale-rail-select"
          className="mb-1.5 block text-xs text-muted-foreground"
        >
          {t('translations.language', 'Language')}
        </Label>
        <Select
          value={value ?? base}
          onValueChange={(v) => {
            if (v) onSelect(v as ContentLang)
          }}
        >
          <SelectTrigger id="locale-rail-select" className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ordered.map((locale) => {
              const status =
                locale === base
                  ? null
                  : localeStatus(item, draft, locale, fields)
              return (
                <SelectItem key={locale} value={locale}>
                  <span lang={locale} className="flex items-center gap-2">
                    {flag(locale)}
                    {languageLabel(locale)}
                    {locale === base
                      ? ` · ${t('translations.base', 'Base')}`
                      : status !== 'complete'
                        ? ' ·'
                        : ''}
                  </span>
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
