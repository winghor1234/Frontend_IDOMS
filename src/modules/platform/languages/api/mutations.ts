import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import type { OrgLanguage } from '@/core/types/auth'

import { languagesKeys } from './query-keys'

/**
 * Every mutation here invalidates `['me']` as well as this module's own keys, and that is the
 * load-bearing part: `/me` is where the REST of the app reads the language set from — the
 * translation editor's tabs, the import template's columns, the language picker. Without it a
 * newly added language would appear on this page and nowhere else until a reload.
 */
function useLanguageMutation<TVars, TData>(
  fn: (vars: TVars) => Promise<TData>
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: languagesKeys.all })
      qc.invalidateQueries({ queryKey: queryKeys.me() })
    },
  })
}

export interface AddLanguageVars {
  code: string
  ui_fallback_code?: string | null
}

export function useAddLanguageMutation() {
  return useLanguageMutation((vars: AddLanguageVars) =>
    apiClient.post<{ language: OrgLanguage }>(endpoints.languages.create, vars)
  )
}

export interface UpdateLanguageVars {
  code: string
  /** CONTENT — may content be authored in this language. */
  enabled?: boolean
  /** INTERFACE — is it offered in the app's language picker. Independent of `enabled`. */
  ui_enabled?: boolean
  ui_fallback_code?: string | null
  sort_order?: number
}

export function useUpdateLanguageMutation() {
  return useLanguageMutation(({ code, ...body }: UpdateLanguageVars) =>
    apiClient.patch<{ language: OrgLanguage }>(
      endpoints.languages.detail(code),
      body
    )
  )
}

export function useDeleteLanguageMutation() {
  return useLanguageMutation((code: string) =>
    apiClient.delete<void>(endpoints.languages.detail(code))
  )
}
