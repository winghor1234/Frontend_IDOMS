import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'

import { DANGER_ZONE_CODES } from '../lib/permission-catalog'
import type { PlatformRole } from './types'

export interface RoleWriteInput {
  name: string
  description?: string | null
  is_active?: boolean
  permission_codes: string[]
  parent_role_id?: string | null
}

function invalidate(qc: ReturnType<typeof useQueryClient>, roleId?: string) {
  qc.invalidateQueries({ queryKey: queryKeys.roles() })
  if (roleId) qc.invalidateQueries({ queryKey: queryKeys.role(roleId) })
}

export function useCreateRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: RoleWriteInput) =>
      apiClient.post<PlatformRole>(endpoints.roles.create, input),
    onSuccess: () => invalidate(qc),
  })
}

export function useUpdateRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; data: Partial<RoleWriteInput> }) =>
      apiClient.patch<PlatformRole>(endpoints.roles.detail(vars.id), vars.data),
    onSuccess: (_, vars) => invalidate(qc, vars.id),
  })
}

export function useDeleteRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<void>(endpoints.roles.detail(id)),
    onSuccess: () => invalidate(qc),
  })
}

/**
 * Toggle a custom role's active status. Reuses the PATCH endpoint (no new route)
 * and applies an optimistic cache update so the inline switch flips instantly,
 * rolling back if the request fails.
 */
export function useSetRoleStatusMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; is_active: boolean }) =>
      apiClient.patch<PlatformRole>(endpoints.roles.detail(vars.id), {
        is_active: vars.is_active,
      }),
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: queryKeys.roles() })
      const previous = qc.getQueryData<PlatformRole[]>(queryKeys.roles())
      qc.setQueryData<PlatformRole[]>(queryKeys.roles(), (old) =>
        old?.map((r) =>
          r.id === vars.id ? { ...r, is_active: vars.is_active } : r
        )
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKeys.roles(), ctx.previous)
    },
    onSettled: (_data, _err, vars) => invalidate(qc, vars.id),
  })
}

/**
 * Clone an existing role (system or custom) into a new editable custom role,
 * carrying over its permission set. Built on the create endpoint — no backend
 * change needed. Danger-zone codes the source may hold are dropped server-side.
 */
export function useDuplicateRoleMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { name: string; source: PlatformRole }) =>
      apiClient.post<PlatformRole>(endpoints.roles.create, {
        name: vars.name,
        description: vars.source.description ?? undefined,
        // The backend refuses Owner-only codes on create; strip them so cloning
        // a system role (e.g. Owner) yields a valid custom role instead of a 422.
        permission_codes: vars.source.permission_codes.filter(
          (c) => !DANGER_ZONE_CODES.includes(c)
        ),
      } satisfies RoleWriteInput),
    onSuccess: () => invalidate(qc),
  })
}
