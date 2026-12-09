import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { queryKeys } from '@/core/api/query-keys'
import { authStore } from '@/core/auth/auth-store'
import { useDebounce } from '@/core/hooks/use-debounce'
import type { UserListParams } from '../model/types'
import { usersApi } from './client'

/**
 * Under the global `queryKeys.users(org)` prefix, shared with the import / export pages, so
 * one invalidation refreshes them all.
 */
function useUserKeys() {
  const org = authStore((s) => s.organization?.id) ?? ''
  const all = queryKeys.users(String(org))
  return {
    all,
    list: (p: UserListParams) => [...all, 'list', p] as const,
    stats: () => [...all, 'stats'] as const,
    detail: (id: string) => [...all, id] as const,
    sessions: (id: string) => [...all, id, 'sessions'] as const,
    username: (name: string) => [...all, 'username', name] as const,
  }
}

export function useUsers(params: UserListParams) {
  const keys = useUserKeys()
  return useQuery({
    queryKey: keys.list(params),
    queryFn: () => usersApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useUserStats() {
  const keys = useUserKeys()
  return useQuery({ queryKey: keys.stats(), queryFn: usersApi.stats })
}

export function useUser(id: string) {
  const keys = useUserKeys()
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: () => usersApi.get(id),
  })
}

export function useUserSessions(id: string, enabled: boolean) {
  const keys = useUserKeys()
  return useQuery({
    queryKey: keys.sessions(id),
    queryFn: () => usersApi.sessions(id).then((r) => r.items),
    enabled,
  })
}

/** Live "is this username free?" while typing; skipped for the name the user already has. */
export function useUsernameCheck(username: string, skip: boolean) {
  const keys = useUserKeys()
  const name = useDebounce(username.trim().toLowerCase(), 350)
  return useQuery({
    queryKey: keys.username(name),
    queryFn: () => usersApi.usernameAvailable(name),
    enabled: Boolean(name) && !skip,
    staleTime: 30_000,
  })
}

/** Any write on a member: refreshes the users lists and the roles' member counts. */
export function useUserWrite<A, R>(fn: (args: A) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: queryKeys.roles() })
    },
  })
}
