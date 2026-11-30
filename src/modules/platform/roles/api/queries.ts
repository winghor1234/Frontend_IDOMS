import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'

import type { PlatformPermission, PlatformRole } from './types'

export type { PlatformPermission, PlatformRole } from './types'

export function usePlatformRolesQuery() {
  return useQuery<PlatformRole[]>({
    queryKey: queryKeys.roles(),
    // The table filters/paginates client-side, so pull the full set (default
    // page size is 20 backend-side); an org realistically has < 100 roles.
    queryFn: () =>
      apiClient.getList<PlatformRole>(`${endpoints.roles.list}?limit=100`),
  })
}

export function usePlatformRoleQuery(roleId: string | undefined) {
  return useQuery<PlatformRole>({
    queryKey: queryKeys.role(roleId ?? ''),
    queryFn: () =>
      apiClient.get<PlatformRole>(endpoints.roles.detail(roleId ?? '')),
    enabled: !!roleId,
  })
}

export function usePermissionsQuery() {
  return useQuery<PlatformPermission[]>({
    queryKey: ['roles', 'permissions'],
    queryFn: () =>
      apiClient.getList<PlatformPermission>(endpoints.roles.permissions),
    staleTime: 5 * 60 * 1000,
  })
}
