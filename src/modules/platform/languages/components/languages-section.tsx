import { Languages as LanguagesIcon, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/api-error'
import type { OrgLanguage } from '@/core/types/auth'
import {
  useAddLanguageMutation,
  useDeleteLanguageMutation,
  useUpdateLanguageMutation,
} from '@/modules/platform/languages/api/mutations'
import { useLanguagesQuery } from '@/modules/platform/languages/api/queries'
import { AddLanguageDialog } from '@/modules/platform/languages/components/add-language-dialog'
import { LanguageCard } from '@/modules/platform/languages/components/language-card'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { FormSectionCard } from '@/shared/components/form/FormSectionCard'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { toErrorMessage } from '@/shared/lib/http/error'

/**
 * Settings ▸ Language — which languages this organization runs in, on two independent axes.
 *
 * The distinction the copy has to carry, because it is the one thing owners get wrong:
 * CONTENT gives their menu a field in that language; INTERFACE decides whether anyone can run
 * the app itself in it. Switching Japanese content on does not translate our buttons, and
 * switching Japanese interface on does not translate their menu.
 *
 * The languages the backend marks built in (`has_ui_bundle`) are always listed and never
 * deletable — the `Add language` picker only ever offers the rest, which are content-only by
 * nature.
 */
export function LanguagesSection() {
  const { t } = useTranslation()
  const { data, isLoading } = useLanguagesQuery()
  const add = useAddLanguageMutation()
  const update = useUpdateLanguageMutation()
  const remove = useDeleteLanguageMutation()

  const [addOpen, setAddOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<OrgLanguage | null>(null)

  const busy = add.isPending || update.isPending || remove.isPending
  const languages = data?.languages ?? []
  const base = data?.base_locale
  const uiOptions = languages.filter((l) => l.has_ui_bundle)
  // Counted here rather than in the row, so each row can tell whether IT is the last one
  // standing without every row recomputing the same filter.
  const uiOnCount = languages.filter((l) => l.ui_enabled).length

  function fail(err: unknown) {
    // A delete refused because translations exist carries the COUNT in `meta`, so the toast can
    // say what would be lost and point at the switch instead of the bin.
    if (ApiError.isApiError(err) && err.code === 'language_in_use') {
      toast.error(
        t('languages.inUse.title', 'That language still has translations'),
        {
          description: err.errorDetail,
        }
      )
      return
    }
    toast.error(toErrorMessage(err))
  }

  /**
   * Reordering swaps two rows' `sort_order`. Two PATCHes rather than one bulk endpoint: the
   * list is a handful of rows, and a dedicated reorder route would be a second write path into
   * the same column.
   */
  function move(index: number, direction: -1 | 1) {
    const a = languages[index]
    const b = languages[index + direction]
    if (!a || !b) return
    update.mutate(
      { code: a.code, sort_order: b.sort_order },
      {
        onError: fail,
        onSuccess: () =>
          update.mutate(
            { code: b.code, sort_order: a.sort_order },
            { onError: fail }
          ),
      }
    )
  }

  return (
    <>
      <FormSectionCard
        icon={<LanguagesIcon className="size-4" />}
        accent="brand"
        title={t('languages.section.title', 'Content languages')}
        description={t(
          'languages.section.description',
          'Interface decides which languages people can run the app in. Content decides which languages your own records can be written in. Turning either off hides it without deleting anything you have already translated.'
        )}
        headerControl={
          <Button size="sm" onClick={() => setAddOpen(true)} disabled={busy}>
            <Plus className="mr-1.5 size-4" />
            {t('languages.section.add', 'Add language')}
          </Button>
        }
      >
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <div className="space-y-2">
            {languages.map((language, i) => (
              <LanguageCard
                key={language.code}
                language={language}
                isBase={language.code === base}
                uiOptions={uiOptions}
                isOnlyUiLanguage={uiOnCount <= 1}
                busy={busy}
                isFirst={i === 0}
                isLast={i === languages.length - 1}
                onToggle={(enabled) =>
                  update.mutate(
                    { code: language.code, enabled },
                    { onError: fail }
                  )
                }
                onToggleUi={(ui_enabled) =>
                  update.mutate(
                    { code: language.code, ui_enabled },
                    { onError: fail }
                  )
                }
                onFallbackChange={(code) =>
                  update.mutate(
                    { code: language.code, ui_fallback_code: code },
                    { onError: fail }
                  )
                }
                onMove={(direction) => move(i, direction)}
                onDelete={() => setPendingDelete(language)}
              />
            ))}
          </div>
        )}
      </FormSectionCard>

      <AddLanguageDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        uiOptions={uiOptions}
        busy={busy}
        onAdd={(code, uiFallback) =>
          add.mutate(
            { code, ui_fallback_code: uiFallback },
            {
              onError: fail,
              onSuccess: () => {
                setAddOpen(false)
                toast.success(t('languages.added', 'Language added'))
              },
            }
          )
        }
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t('languages.delete.title', {
          defaultValue: 'Delete {{language}}?',
          language: pendingDelete?.english_name ?? '',
        })}
        // Deliberately steers toward the switch. Delete is the escape hatch for a language
        // added by mistake; the server refuses it outright once translations exist.
        description={t(
          'languages.delete.description',
          'This removes the language from your content forms. If you have already translated anything into it, delete will be refused — turn it off instead to keep your work.'
        )}
        confirmLabel={t('common.delete', 'Delete')}
        isLoading={remove.isPending}
        onConfirm={() => {
          const target = pendingDelete
          if (!target) return
          remove.mutate(target.code, {
            onError: fail,
            onSuccess: () =>
              toast.success(t('languages.deleted', 'Language deleted')),
            onSettled: () => setPendingDelete(null),
          })
        }}
      />
    </>
  )
}
