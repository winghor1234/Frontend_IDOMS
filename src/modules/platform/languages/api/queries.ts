import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import type { OrgLanguage } from '@/core/types/auth'

import { languagesKeys } from './query-keys'

/** One catalog entry, plus whether this org has already added it. */
export interface CatalogLanguage {
  code: string
  native_name: string
  english_name: string
  intl_tag: string
  direction: 'ltr' | 'rtl'
  /** False => the apps ship no interface strings for it, so it needs a UI fallback. */
  has_ui_bundle: boolean
  /** ISO 3166-1 alpha-2 of the flag shown beside it. Chosen by the server, not derived here. */
  flag_code: string
  /** Root-relative backend path; resolve with `buildStaticUrl`. */
  flag_url: string
  /** Continent of `flag_code` — what the picker's chips filter on. Server-sent English. */
  region: string
  /** UN subregion of `flag_code` — the zone heading in the picker. Server-sent English. */
  subregion: string
  /** Already one of this org's languages — enabled or not. The picker greys these out. */
  added: boolean
}

export interface LanguagesList {
  base_locale: string
  /** INCLUDING disabled — this is the management view, not the render list. */
  languages: OrgLanguage[]
}

export function useLanguagesQuery() {
  return useQuery<LanguagesList>({
    queryKey: languagesKeys.list(),
    queryFn: () => apiClient.get<LanguagesList>(endpoints.languages.list),
  })
}

export function useLanguageCatalogQuery(enabled: boolean) {
  return useQuery<{ languages: CatalogLanguage[] }>({
    queryKey: languagesKeys.catalog(),
    queryFn: () =>
      apiClient.get<{ languages: CatalogLanguage[] }>(
        endpoints.languages.catalog
      ),
    // Only fetched when the "Add language" dialog opens: a catalog that changes on deploy,
    // not on tenant action, so there is no reason to pay for them on page load.
    enabled,
    staleTime: 5 * 60_000,
  })
}
