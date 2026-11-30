import type { MemberStatus } from '../api/types'

/** URL-synced search params for the users list route (see route-exports/users-index). */
export type UsersListSearchParams = {
  page?: number
  limit?: number
  search?: string
  /** Derived-status filter; undefined = the "All" stat card. */
  status?: MemberStatus
  role_id?: string
}
