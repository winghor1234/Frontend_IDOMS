import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { translationsApi } from './api'
import { translationsKeys } from './query-keys'
import type { TranslatableEntity, TranslationsPayload } from './types'

/**
 * Every locale for one record, unresolved — the EDITOR read.
 *
 * Deliberately not the same shape the rest of the app consumes: a list or detail response
 * carries ONE resolved string per field, because a consumer should never have to know a
 * fallback happened. The editor is the one place that must see the gaps, so it asks for the
 * raw map instead.
 */
export function useTranslationsQuery(
  entityType: TranslatableEntity,
  id: string | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: translationsKeys.detail(entityType, id ?? ''),
    queryFn: () => translationsApi.get(entityType, id as string),
    enabled: Boolean(id) && enabled,
  })
}

export function useUpdateTranslationsMutation(
  entityType: TranslatableEntity,
  id: string | undefined
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (translations: TranslationsPayload) =>
      translationsApi.put(entityType, id as string, translations),
    onSuccess: (item) => {
      qc.setQueryData(translationsKeys.detail(entityType, id ?? ''), item)
    },
  })
}
