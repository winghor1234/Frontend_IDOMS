import { Copy } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Flag } from '@/shared/components/ui/flag'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import type {
  ContentLang,
  TranslationsItem,
  TranslationsPayload,
} from '@/shared/translations'
import {
  baseIsEmpty,
  copyFromBase,
  setDraftValue,
  valueFor,
} from '@/shared/translations'
import { languageLabel, orgLanguage } from '@/shared/translations/org-languages'
import type { TranslatableFieldSpec } from './TranslationsEditorBody'

interface Props {
  item: TranslationsItem
  locale: ContentLang
  fields: TranslatableFieldSpec[]
  draft: TranslationsPayload
  onDraftChange: (next: TranslationsPayload) => void
  /** Shows a flag + endonym heading. Only in the stacked "All languages" layout — in "One
   *  language" the rail beside the panel already says which language is active. */
  showHeading?: boolean
  className?: string
}

/** Warn before the hard `maxLength` cap is actually hit, or the counter is purely decorative. */
const NEAR_LIMIT_RATIO = 0.9

/**
 * One language's translatable fields, plus its "Copy from base" action. Used by both layout
 * modes: the single active panel in One-language, and each entry of the stacked list in
 * All-languages — one implementation, so the two modes cannot render a field differently.
 *
 * The base value is shown twice, deliberately: once as the `placeholder` (so an EMPTY field
 * still shows what it falls back to) and once as a persistent reference line ABOVE the input
 * (so a field that already has SOME text — where a placeholder cannot show — still keeps the
 * source visible to translate against, instead of forcing a second window or a memorized
 * value).
 *
 * The forwarded ref is the scroll/focus target for the `?lang=` deep link and the language
 * rail's jump action in All-languages mode.
 */
export const TranslationLanguagePanel = React.forwardRef<HTMLDivElement, Props>(
  function TranslationLanguagePanel(
    { item, locale, fields, draft, onDraftChange, showHeading, className },
    ref
  ) {
    const { t } = useTranslation()
    const fieldNames = fields.map((f) => f.name)
    const baseEmpty = baseIsEmpty(item, fieldNames)
    const nothingToCopy = fieldNames.every(
      (f) => valueFor(item, draft, locale, f).trim() !== ''
    )
    const entry = orgLanguage(locale)
    const baseEntry = orgLanguage(item.base_locale)

    const handleCopyFromBase = () => {
      onDraftChange(copyFromBase(item, draft, locale, fieldNames))
      toast.success(
        t('translations.copiedFromBase', 'Copied from the base language')
      )
    }

    return (
      <div
        ref={ref}
        id={`tr-panel-${locale}`}
        tabIndex={-1}
        className={cn('space-y-4 outline-none', className)}
      >
        <div className="flex items-center justify-between gap-2">
          {showHeading ? (
            <div className="flex items-center gap-1.5 text-sm font-medium">
              {entry ? (
                <Flag
                  src={entry.flag_url}
                  code={entry.flag_code}
                  className="h-3 w-4.5"
                />
              ) : null}
              <span lang={locale}>{languageLabel(locale)}</span>
            </div>
          ) : (
            <span />
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={baseEmpty || nothingToCopy}
            onClick={handleCopyFromBase}
            title={
              baseEmpty
                ? t(
                    'translations.copyFromBaseEmpty',
                    'The base language fields are empty.'
                  )
                : undefined
            }
          >
            <Copy className="size-3.5" aria-hidden />
            {t('translations.copyFromBase', 'Copy from base')}
          </Button>
        </div>

        {fields.map((f) => {
          const id = `tr-${locale}-${f.name}`
          const baseValue = item.fields[f.name]?.[item.base_locale] ?? ''
          const value = valueFor(item, draft, locale, f.name)
          const empty = value.trim() === ''
          const nearLimit = f.maxLength
            ? value.length >= f.maxLength * NEAR_LIMIT_RATIO
            : false
          return (
            <div key={f.name} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor={id}>{f.label}</Label>
                {f.maxLength ? (
                  <span
                    className={cn(
                      'text-xs tabular-nums',
                      nearLimit ? 'text-warning' : 'text-muted-foreground'
                    )}
                  >
                    {value.length}/{f.maxLength}
                  </span>
                ) : null}
              </div>

              {baseValue.trim() ? (
                <div className="flex items-start gap-1.5 rounded-md bg-muted/50 px-2 py-1.5 text-xs text-muted-foreground">
                  {baseEntry ? (
                    <Flag
                      src={baseEntry.flag_url}
                      code={baseEntry.flag_code}
                      className="mt-0.5 h-2.5 w-3.5 shrink-0"
                    />
                  ) : null}
                  <span
                    className="line-clamp-2 flex-1"
                    dir={baseEntry?.direction ?? 'ltr'}
                    lang={item.base_locale}
                  >
                    {baseValue}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onDraftChange(
                        setDraftValue(draft, locale, f.name, baseValue)
                      )
                    }
                    title={t('translations.copyFromBase', 'Copy from base')}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="size-3" aria-hidden />
                    <span className="sr-only">
                      {t('translations.copyFromBase', 'Copy from base')}
                    </span>
                  </button>
                </div>
              ) : null}

              {f.multiline ? (
                <Textarea
                  id={id}
                  rows={3}
                  maxLength={f.maxLength}
                  value={value}
                  placeholder={baseValue}
                  dir={entry?.direction ?? 'ltr'}
                  lang={locale}
                  onChange={(e) =>
                    onDraftChange(
                      setDraftValue(draft, locale, f.name, e.target.value)
                    )
                  }
                />
              ) : (
                <Input
                  id={id}
                  maxLength={f.maxLength}
                  value={value}
                  placeholder={baseValue}
                  dir={entry?.direction ?? 'ltr'}
                  lang={locale}
                  onChange={(e) =>
                    onDraftChange(
                      setDraftValue(draft, locale, f.name, e.target.value)
                    )
                  }
                />
              )}
              {empty && (
                <p className="text-xs text-muted-foreground">
                  {t(
                    'translations.fallsBack',
                    'Empty — falls back to the base language.'
                  )}
                </p>
              )}
            </div>
          )
        })}
      </div>
    )
  }
)
