import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import { authStore } from '@/core/auth/auth-store'

import type { OrganizationApiPayload } from '../model/mappers'
import type { PlatformOrganization } from './queries'

/**
 * The org is read from two places that never talk to each other: the `['organizations']`
 * query (dashboard hero, org profile) and the auth store's `organization` — which is
 * populated ONCE from `/me` at boot. Without this write, a renamed org keeps its old
 * name in the dashboard hero, the account-header badge and every printed purchase
 * order until a full reload; likewise a replaced logo.
 *
 * Every field the store's `Organization` carries is refreshed, since the API response
 * is the newest truth for all of them.
 */
function applyOrganizationToCaches(
  qc: ReturnType<typeof useQueryClient>,
  org: PlatformOrganization
): void {
  qc.setQueryData(queryKeys.organizations(), org)
  const s = authStore.getState()
  if (s.user && s.organization) {
    s.setAuth(
      s.user,
      {
        ...s.organization,
        name: org.name,
        // The store types slug as non-nullable and the API as nullable. A real row
        // always has one (@unique, generated at creation), so keep the old value
        // rather than write null through a field that forbids it.
        slug: org.slug ?? s.organization.slug,
        logo_url: org.logo_url,
        // Note the rename: the store calls it `currency`, the API `currency_code`.
        currency: org.currency_code,
        locale: org.locale,
      },
      s.role,
      s.permissions,
      s.entitlements
    )
  }
}

/** PATCH the org profile. See `toOrganizationApiPayload` for what may be sent. */
export function useUpdateOrganizationMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: OrganizationApiPayload) =>
      apiClient.patch<PlatformOrganization>(
        endpoints.organizations.update,
        body
      ),
    onSuccess: (org) => applyOrganizationToCaches(qc, org),
  })
}

export function useUploadOrganizationLogoMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return apiClient.postForm<PlatformOrganization>(
        endpoints.organizations.logo,
        form
      )
    },
    onSuccess: (org) => applyOrganizationToCaches(qc, org),
  })
}

export function useDeleteOrganizationLogoMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiClient.delete<PlatformOrganization>(endpoints.organizations.logo),
    onSuccess: (org) => applyOrganizationToCaches(qc, org),
  })
}
