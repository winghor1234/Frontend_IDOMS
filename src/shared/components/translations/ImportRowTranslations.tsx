import { ChevronDown, Languages } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { FormInput } from '@/shared/components/form'
import { Badge } from '@/shared/components/ui/badge'
import { useContentBaseLocale } from '@/shared/translations'
import { useOrgLanguages } from '@/shared/translations/use-org-languages'

export interface ImportTranslationField {
  /** The base column this translates — must match the backend registry. */
  field: string
  label: string
}

interface Props {
  /** RHF path to the row, e.g. `rows.3`. */
  prefix: string
  fields: ImportTranslationField[]
}

/**
 * Per-locale cells for one import row.
 *
 * Collapsed by default. A sheet carries one column per enabled language × two fields, and most
 * imports fill none of them — putting all those inputs inline would treble the height of every
 * row in a 500-row review for a feature most operators never touch. The summary line says how
 * many are filled, so a row that DOES carry translations is still visible without expanding.
 *
 * The organization's base language is shown but disabled: the plain `name` column is the
 * authority for it, the server ignores that sheet column, and an editable input here would
 * imply otherwise.
 */
export function ImportRowTranslations({ prefix, fields }: Props) {
  const { t } = useTranslation()
  const base = useContentBaseLocale()
  // The org's OWN languages, not a hardcoded five. An org that added Japanese gets a Japanese
  // cell here for the same reason it gets a Japanese tab in the editor — one source, one list.
  const languages = useOrgLanguages()
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-lg border border-border/70 bg-muted/30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium"
      >
        <Languages aria-hidden className="size-4 text-muted-foreground" />
        <span>{t('translations.section')}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            'ml-auto size-4 text-muted-foreground transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 border-t px-3 py-3 sm:grid-cols-2">
          {languages.map(({ code: locale, native_name }) =>
            fields.map((f) => {
              const isBase = locale === base
              return (
                <FormInput
                  key={`${locale}.${f.field}`}
                  name={`${prefix}.translations.${locale}.${f.field}`}
                  label={
                    <span className="flex items-center gap-1.5">
                      <span>
                        <span lang={locale}>{native_name}</span> · {f.label}
                      </span>
                      {isBase && (
                        <Badge
                          variant="secondary"
                          className="px-1 py-0 text-[10px] font-medium"
                        >
                          {t('translations.base')}
                        </Badge>
                      )}
                    </span>
                  }
                  disabled={isBase}
                  hint={
                    isBase ? t('translations.importBaseIgnored') : undefined
                  }
                />
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
