import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryClient } from '@/app/providers/query-provider'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { authStore } from '@/core/auth/auth-store'

export type ThemePreference = 'light' | 'dark' | 'system'

/**
 * Closed sets — MUST match the backend exactly
 * (`nafri-backend/src/modules/me/me.schema.ts`). A value present on
 * one side only yields a 422 the UI can't explain, so keep these in lockstep.
 *   - `date_format` / `time_format` are date-fns tokens; the UI renders a live
 *     EXAMPLE (e.g. `23/07/2026`), never the raw mask.
 *   - `landing_route` is an ALLOWLIST replayed as a post-sign-in redirect.
 */
export const DATE_FORMATS = [
  'dd/MM/yyyy',
  'MM/dd/yyyy',
  'yyyy-MM-dd',
  'd MMM yyyy',
  'MMM d, yyyy',
] as const
export const TIME_FORMATS = ['HH:mm', 'h:mm a'] as const
export const LANDING_ROUTES = ['/dashboard'] as const
export const DENSITIES = ['comfortable', 'compact'] as const
export type DateFormat = (typeof DATE_FORMATS)[number]
export type TimeFormat = (typeof TIME_FORMATS)[number]
export type LandingRoute = (typeof LANDING_ROUTES)[number]
export type Density = (typeof DENSITIES)[number]

export interface MePreferences {
  locale: string
  theme: ThemePreference
  currency_display_override: string | null
  marketing_opt_in: boolean
  // ── regional / appearance (added with the "My account" feature) ──
  density: Density
  reduce_motion: boolean
  timezone: string | null
  date_format: DateFormat
  time_format: TimeFormat
  number_locale: string
  landing_route: LandingRoute
}

export type MePreferencesPatch = Partial<MePreferences>

/**
 * Sensible client-side fallbacks for the FEW places that need a value before the
 * server response lands (pre-hydration formatting). Once `/me/preferences`
 * resolves, the server object is the single source of truth.
 */
export const DEFAULT_ME_PREFERENCES: MePreferences = {
  locale: 'en-US',
  theme: 'light',
  currency_display_override: null,
  marketing_opt_in: false,
  density: 'comfortable',
  reduce_motion: false,
  timezone: null,
  date_format: 'MMM d, yyyy',
  time_format: 'HH:mm',
  number_locale: 'en-US',
  landing_route: '/dashboard',
}

export const ME_PREFERENCES_KEY = ['me', 'preferences'] as const

/**
 * Read the CACHED preferences synchronously, outside React — mirrors how
 * `core/i18n/currency.ts` reads the org locale from a global store. Returns
 * `undefined` until `/me/preferences` has resolved at least once.
 */
export function getCachedMePreferences(): MePreferences | undefined {
  return queryClient.getQueryData<MePreferences>(ME_PREFERENCES_KEY)
}

export function useMePreferencesQuery() {
  // Topbar mounts this hook; if `_app.tsx` ever fails to redirect on a stale
  // token (e.g. token present but expired) we still don't want a 401 storm.
  // Gate on `user` so the query only fires after the auth store is hydrated.
  const userId = authStore((s) => s.user?.id)
  return useQuery<MePreferences>({
    queryKey: ME_PREFERENCES_KEY,
    queryFn: () => apiClient.get<MePreferences>(endpoints.me.preferences),
    enabled: Boolean(userId),
    staleTime: 5 * 60_000,
    retry: (failureCount, error) => {
      const status = (error as { status?: number } | null)?.status
      if (status === 401 || status === 403) return false
      return failureCount < 1
    },
    refetchOnWindowFocus: false,
  })
}

export function useUpdateMePreferencesMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: MePreferencesPatch) =>
      apiClient.patch<MePreferences>(endpoints.me.preferences, patch),
    onSuccess: (data) => {
      qc.setQueryData(ME_PREFERENCES_KEY, data)
    },
  })
}
