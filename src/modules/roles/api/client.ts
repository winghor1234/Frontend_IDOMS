import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import type { Permission, Role, RoleMember, RolePayload } from '../model/types'

/** ບົດບາດ ແລະສິດ — an org has a few dozen roles at most, so the list comes whole. */
export const rolesApi = {
  list: () => apiClient.getList<Role>(`${endpoints.roles.list}?limit=100`),
  get: (id: string) => apiClient.get<Role>(endpoints.roles.detail(id)),
  permissions: () => apiClient.getList<Permission>(endpoints.roles.permissions),
  members: (id: string) =>
    apiClient.getList<RoleMember>(endpoints.roles.members(id)),
  create: (body: RolePayload) =>
    apiClient.post<Role>(endpoints.roles.create, body),
  update: (id: string, body: RolePayload) =>
    apiClient.patch<Role>(endpoints.roles.detail(id), body),
  remove: (id: string) => apiClient.delete<void>(endpoints.roles.detail(id)),
}
