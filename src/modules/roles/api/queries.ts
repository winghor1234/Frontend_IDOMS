import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/core/api/query-keys'
import type { RolePayload } from '../model/types'
import { rolesApi } from './client'

/**
 * The global `queryKeys.roles*` keys, shared with the users pages (role pickers) and the
 * trash page, so one invalidation refreshes them all.
 */
export const rolesKeys = {
  all: queryKeys.roles(),
  detail: (id: string) => queryKeys.role(id),
  members: (id: string) => [...queryKeys.role(id), 'members'] as const,
  permissions: () => queryKeys.permissions(),
}

export function useRoles() {
  return useQuery({ queryKey: rolesKeys.all, queryFn: rolesApi.list })
}

export function useRole(id: string | undefined) {
  return useQuery({
    queryKey: rolesKeys.detail(id ?? ''),
    queryFn: () => rolesApi.get(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useRoleMembers(id: string) {
  return useQuery({
    queryKey: rolesKeys.members(id),
    queryFn: () => rolesApi.members(id),
  })
}

export function usePermissionCatalog() {
  return useQuery({
    queryKey: rolesKeys.permissions(),
    queryFn: rolesApi.permissions,
    staleTime: 5 * 60_000,
  })
}

export type RoleWrite =
  | { kind: 'create'; body: RolePayload }
  | { kind: 'update'; id: string; body: RolePayload }
  | { kind: 'remove'; id: string }

export function useRoleWrite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (w: RoleWrite) => {
      if (w.kind === 'create') return rolesApi.create(w.body)
      if (w.kind === 'update') return rolesApi.update(w.id, w.body)
      return rolesApi.remove(w.id).then(() => undefined)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: rolesKeys.all }),
  })
}
