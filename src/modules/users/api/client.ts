import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type {
  InviteIssued,
  Member,
  MemberStatus,
  ResetIssued,
  Session,
  UserListParams,
  UsernameAvailability,
  UserStats,
} from '../model/types'

const u = endpoints.users

/** ຜູ້ໃຊ້ — staff accounts of the department (the administrator manages them). */
export const usersApi = {
  list: (params: UserListParams) =>
    apiClient.get<Paginated<Member>>(`${u.list}${toQuery(params)}`),
  stats: () => apiClient.get<UserStats>(u.stats),
  get: (id: string) => apiClient.get<Member>(u.detail(id)),
  usernameAvailable: (username: string) =>
    apiClient.get<UsernameAvailability>(
      `${u.usernameAvailable}${toQuery({ username })}`
    ),
  invite: (body: object) => apiClient.post<InviteIssued>(u.invite, body),
  update: (id: string, body: object) =>
    apiClient.patch<Member>(u.detail(id), body),
  profile: (id: string, body: object) =>
    apiClient.put<Member>(u.profile(id), body),
  assignRole: (id: string, roleId: string) =>
    apiClient.post<Member>(u.assignRole(id), { role_id: roleId }),
  setStatus: (
    id: string,
    status: Exclude<MemberStatus, 'PENDING'>,
    reason?: string
  ) =>
    apiClient.post<Member>(u.setStatus(id), { status, reason: reason ?? null }),
  resendInvite: (memberId: string) =>
    apiClient.post<InviteIssued>(u.resendInvite, {
      member_id: memberId,
      send_email: true,
    }),
  sendPasswordReset: (id: string) =>
    apiClient.post<ResetIssued>(u.sendPasswordReset(id)),
  resetMfa: (id: string) => apiClient.post<Member>(u.resetMfa(id)),
  sessions: (id: string) => apiClient.get<{ items: Session[] }>(u.sessions(id)),
  revokeSession: (id: string, sessionId: string) =>
    apiClient.delete<void>(u.session(id, sessionId)),
}
