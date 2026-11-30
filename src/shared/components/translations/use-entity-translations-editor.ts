import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type {
  TranslatableEntity,
  TranslationsItem,
  TranslationsPayload,
} from '@/shared/translations'
import {
  contentBaseLocale,
  draftIsDirty,
  sanitizeTranslationsPayload,
  translatedCount,
  useTranslationsQuery,
  useUpdateTranslationsMutation,
} from '@/shared/translations'
import { orgLanguageCodes } from '@/shared/translations/org-languages'
import type { TranslatableFieldSpec } from './TranslationsEditorBody'

export interface EntityTranslationsEditor {
  item: TranslationsItem | undefined
  isLoading: boolean
  draft: TranslationsPayload
  setDraft: (next: TranslationsPayload) => void
  /** Value-based — see `draftIsDirty`. False right after a successful save, even though the
   *  draft object itself is only cleared a render later. */
  dirty: boolean
  saving: boolean
  progress: { done: number; total: number } | undefined
  /**
   * Writes the pending draft. Resolves immediately, with no request, when nothing is dirty —
   * so a caller (a parent form's own submit) can always `await` this unconditionally right
   * after its own save, instead of translations riding a second, easy-to-miss Save button.
   */
  save: () => Promise<void>
}

/**
 * Owns the fetch, in-progress draft, and save mutation for one record's translations.
 *
 * Deliberately lifted out of the sheet that renders the fields: a hook that only the sheet
 * instantiates only saves when the sheet's OWN Save button is clicked, which is exactly the
 * "two Save buttons" trap this replaces. Instantiated once at the form/editor level instead,
 * so both the sheet's footer AND the parent form's own submit can trigger the same `save()`.
 */
export function useEntityTranslationsEditor(
  entityType: TranslatableEntity,
  entityId: string,
  fields: TranslatableFieldSpec[],
  seedDraft?: TranslationsPayload
): EntityTranslationsEditor {
  const { t } = useTranslation()
  const [draft, setDraft] = React.useState<TranslationsPayload>(
    () => seedDraft ?? {}
  )
  const query = useTranslationsQuery(entityType, entityId)
  const update = useUpdateTranslationsMutation(entityType, entityId)
  const fieldNames = React.useMemo(() => fields.map((f) => f.name), [fields])

  const dirty = query.data ? draftIsDirty(query.data, draft, fieldNames) : false

  const save = React.useCallback(async () => {
    if (!query.data || !dirty) return
    const clean = sanitizeTranslationsPayload(draft, {
      base: query.data.base_locale ?? contentBaseLocale(),
      enabled: orgLanguageCodes(),
      fields: fieldNames,
      mode: 'update',
    })
    try {
      await update.mutateAsync(clean)
      setDraft({})
      toast.success(t('translations.saved'))
    } catch (err) {
      // Draft is deliberately left in place on failure — the leave-guard keeps protecting it,
      // and the operator can retry from the same sheet without retyping anything.
      toast.error(
        err instanceof Error ? err.message : t('translations.saveFailed')
      )
    }
  }, [dirty, draft, fieldNames, query.data, t, update])

  return {
    item: query.data,
    isLoading: query.isLoading,
    draft,
    setDraft,
    dirty,
    saving: update.isPending,
    progress: query.data
      ? translatedCount(query.data, draft, fieldNames)
      : undefined,
    save,
  }
}
