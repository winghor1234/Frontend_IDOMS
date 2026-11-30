import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type {
  ContentLang,
  TranslationsItem,
  TranslationsPayload,
} from '@/shared/translations'
import { LanguageRail } from './LanguageRail'
import { TranslationLanguagePanel } from './TranslationLanguagePanel'
import { useTranslationsDeepLinkLocale } from './use-translations-deep-link'
import type { TranslationsLayoutMode } from './use-translations-layout-mode'

export interface TranslatableFieldSpec {
  /** Column name on the record — must match the backend registry (`name`, `description`). */
  name: string
  label: string
  multiline?: boolean
  maxLength?: number
}

interface Props {
  item: TranslationsItem | undefined
  isLoading?: boolean
  fields: TranslatableFieldSpec[]
  /** Draft edits, owned by the parent so it can save (or hold onto, pre-save) them. */
  draft: TranslationsPayload
  onDraftChange: (next: TranslationsPayload) => void
  mode: TranslationsLayoutMode
  /** Rendered in place of the base panel — the record's OWN form fields. Never shown in
   *  All-languages mode: base is a legend row there, not a panel (see `LanguageRail`). */
  baseSlot?: React.ReactNode
  className?: string
  railClassName?: string
  /** Caps the stacked All-languages list's height. Left unset inside the sheet, where an
   *  ancestor already owns the scroll container; set by the inline create-mode card so it
   *  doesn't grow unbounded on the page. */
  panelClassName?: string
}

/**
 * Per-locale editing for a record's translatable text, in One-language or All-languages
 * layout — a language RAIL on the left (replaces the old horizontal tab strip, which wrapped
 * to several rows once an org enabled more than a handful of languages), the active field
 * group on the right.
 *
 * The rail stays mounted and fully visible in BOTH modes: One shows a single active panel and
 * uses the rail to switch between locales, All stacks every panel and uses the SAME rail to
 * jump-scroll to one — so "what's still missing" is always in view, not only in one layout.
 *
 * The base tab/legend is never a second way to write the base value — that value IS the
 * record's own column, edited only via `baseSlot`, so it keeps its own validation and its own
 * audit diff.
 *
 * Uncontrolled `Input`/`Textarea` inside `TranslationLanguagePanel` are deliberate: these are
 * NOT react-hook-form fields. Registering every locale × N fields into the parent form would
 * put a sparse per-locale map into a schema that validates a flat record; the draft is a plain
 * object the parent saves (or holds) alongside it.
 */
export function TranslationsEditorBody({
  item,
  isLoading,
  fields,
  draft,
  onDraftChange,
  mode,
  baseSlot,
  className,
  railClassName,
  panelClassName,
}: Props) {
  const { t } = useTranslation()
  const [active, setActive] = React.useState<ContentLang | null>(null)
  const panelRefs = React.useRef<
    Partial<Record<ContentLang, HTMLDivElement | null>>
  >({})
  const modeRef = React.useRef(mode)
  modeRef.current = mode

  const deepLinkLocale = useTranslationsDeepLinkLocale(
    item?.base_locale ?? '',
    item?.locales ?? []
  )

  const jumpTo = React.useCallback((locale: ContentLang) => {
    const el = panelRefs.current[locale]
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    el?.querySelector<HTMLElement>('input, textarea')?.focus()
  }, [])

  React.useEffect(() => {
    if (!deepLinkLocale) return
    setActive(deepLinkLocale)
    if (modeRef.current === 'all') {
      // Panels in All mode are always mounted, but wait a frame so layout has settled before
      // measuring where to scroll.
      requestAnimationFrame(() => jumpTo(deepLinkLocale))
    }
  }, [deepLinkLocale, jumpTo])

  if (isLoading || !item) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-9 w-full max-w-md" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }

  const base = item.base_locale
  const hasOtherLanguages = item.locales.length > 1

  if (!hasOtherLanguages) {
    return (
      <p className="text-sm text-muted-foreground">
        {t(
          'translations.noOtherLanguages',
          'This organization publishes in one language only.'
        )}
      </p>
    )
  }

  const fieldNames = fields.map((f) => f.name)
  const current = active ?? base

  return (
    <div
      className={cn('grid gap-4 sm:grid-cols-[13rem_minmax(0,1fr)]', className)}
    >
      <LanguageRail
        locales={item.locales}
        base={base}
        value={current}
        item={item}
        draft={draft}
        fields={fieldNames}
        variant={mode === 'all' ? 'jump' : 'select'}
        onSelect={mode === 'all' ? jumpTo : setActive}
        className={railClassName}
      />

      {mode === 'all' ? (
        <div className={cn('min-w-0 space-y-6', panelClassName)}>
          <p className="text-xs text-muted-foreground">
            {t(
              'translations.allLanguagesHint',
              'Every language at once. Empty fields fall back to the base language.'
            )}
          </p>
          {item.locales
            .filter((l) => l !== base)
            .map((locale) => (
              <TranslationLanguagePanel
                key={locale}
                ref={(el) => {
                  panelRefs.current[locale] = el
                }}
                item={item}
                locale={locale}
                fields={fields}
                draft={draft}
                onDraftChange={onDraftChange}
                showHeading
                className="border-t pt-4 first:border-t-0 first:pt-0"
              />
            ))}
        </div>
      ) : (
        <div className="min-w-0">
          {current === base ? (
            baseSlot
          ) : (
            <TranslationLanguagePanel
              item={item}
              locale={current}
              fields={fields}
              draft={draft}
              onDraftChange={onDraftChange}
            />
          )}
        </div>
      )}
    </div>
  )
}
