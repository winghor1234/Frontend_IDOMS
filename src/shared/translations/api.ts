import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import type { ApiResponse } from '@/core/types/api'
import type {
  TranslatableEntity,
  TranslationsItem,
  TranslationsPayload,
} from './types'

/**
 * `ApiResponse<T>.data` is `T | { item: T }` — the modules API wraps a single record in
 * `item`, and the shared type models both. Narrowed once here rather than at each call.
 */
const unwrap = (
  data: TranslationsItem | { item: TranslationsItem }
): TranslationsItem => ('item' in data ? data.item : data)

/**
 * Transport for the per-locale content editor.
 *
 * Written in the same one-line `apiClient.get<T>(...)` shape the other shared clients use —
 * `scripts/api-path-inventory.mjs` matches call sites on that exact form, and a request it
 * cannot parse never reaches `.api-paths.baseline.txt`, so a mistyped path here would only
 * ever surface as a runtime 404.
 */
export const translationsApi = {
  async get(entityType: TranslatableEntity, id: string) {
    const res = await apiClient.get<ApiResponse<TranslationsItem>>(
      endpoints.translations.detail(entityType, id)
    )
    return unwrap(res.data)
  },

  async put(
    entityType: TranslatableEntity,
    id: string,
    translations: TranslationsPayload
  ) {
    const res = await apiClient.put<ApiResponse<TranslationsItem>>(
      endpoints.translations.detail(entityType, id),
      { translations }
    )
    return unwrap(res.data)
  },
}
