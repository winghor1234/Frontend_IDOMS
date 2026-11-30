import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { moduleKey } from '@/core/api/query-keys'
import { toQuery } from '@/core/api/query-string'

/**
 * Every country, as the backend groups them.
 *
 * REFERENCE DATA, NOT TENANT DATA. The response is byte-identical for every organization and
 * changes only when the world does, so it is cached for the session rather than refetched per
 * mount — an address form that opens twenty times pays for one request.
 *
 * ORDER IS THE SERVER'S. Continents run nearest-market-first (Asia, Oceania, Europe, Americas,
 * Africa, Antarctic), zones nearest-first inside each, countries A–Z inside a zone. Render the
 * array as it arrives; sorting it here would be a second opinion that five apps could each
 * hold differently.
 */
export interface Country {
  /** ISO 3166-1 alpha-2, UPPERCASE. What a `country` column stores. */
  code: string
  code3: string
  name_en: string
  official_name: string
  region: string
  /** UN M49 subregion — the "zone" a picker groups by. Empty for the Antarctic territories. */
  subregion: string
  /** E.164 prefix, e.g. `+856`. Empty where a country has several. */
  calling_code: string
  currency: string
  /** Root-relative backend path; pass straight to `<Flag src=…>`, which resolves the origin. */
  flag_url: string
}

export interface CountryZone {
  subregion: string
  countries: Country[]
}
export interface CountryContinent {
  region: string
  zones: CountryZone[]
}

/**
 * Derived from `moduleKey`, never retyped — see the rules at the top of `core/api/query-keys.ts`.
 * The search term is part of the key, so two open pickers with different terms do not fight.
 */
export const countriesKeys = {
  all: moduleKey('countries'),
  grouped: (search?: string) =>
    [...countriesKeys.all, 'grouped', search ?? ''] as const,
  flat: (search?: string) =>
    [...countriesKeys.all, 'flat', search ?? ''] as const,
}

/** Grouped by continent then zone — the shape a grouped picker renders directly. */
export function useCountriesQuery(search?: string) {
  return useQuery<{ continents: CountryContinent[] }>({
    queryKey: countriesKeys.grouped(search),
    queryFn: () =>
      apiClient.get<{ continents: CountryContinent[] }>(
        `${endpoints.countries.list}${toQuery({ shape: 'grouped', search })}`
      ),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
  })
}

/** The same rows in the same order, one level deep — for a lookup table or a flat combobox. */
export function useCountryListQuery(search?: string) {
  return useQuery<{ countries: Country[] }>({
    queryKey: countriesKeys.flat(search),
    queryFn: () =>
      apiClient.get<{ countries: Country[] }>(
        `${endpoints.countries.list}${toQuery({ shape: 'flat', search })}`
      ),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
  })
}
