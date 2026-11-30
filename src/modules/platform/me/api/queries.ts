import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { type BiometricDevice, listBiometricDevices } from '@/core/webauthn'

import type { ApiKey, MfaStatus, Session, SessionList } from './types'

/** `active` = your signed-in devices; `all` = the sign-in history (ended ones too). */
export type SessionScope = 'active' | 'all'

export const meKeys = {
  mfa: () => ['me', 'mfa'] as const,
  apiKeys: () => ['me', 'api-keys'] as const,
  /** Prefix key — invalidating it refreshes every scope at once. */
  sessions: () => ['me', 'sessions'] as const,
  sessionList: (scope: SessionScope) => ['me', 'sessions', scope] as const,
  session: (id: string) => ['me', 'sessions', 'detail', id] as const,
  passkeys: () => ['me', 'passkeys'] as const,
}

/**
 * The caller's registered passkeys. Deliberately NOT gated on `isBiometricSupported()`:
 * the list describes the ACCOUNT, and a passkey enrolled on a phone must still be
 * removable from a desktop that has no sensor of its own.
 */
export function usePasskeysQuery(options?: { enabled?: boolean }) {
  return useQuery<{ items: BiometricDevice[] }>({
    queryKey: meKeys.passkeys(),
    queryFn: listBiometricDevices,
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  })
}

export function useMfaStatusQuery() {
  return useQuery<MfaStatus>({
    queryKey: meKeys.mfa(),
    queryFn: () => apiClient.get<MfaStatus>(endpoints.me.security.mfaStatus),
  })
}

export function useApiKeysQuery() {
  return useQuery<ApiKey[]>({
    queryKey: meKeys.apiKeys(),
    queryFn: () => apiClient.get<ApiKey[]>(endpoints.me.security.apiKeys),
  })
}

/**
 * The session list. `last_active_at` moves on every token refresh, so this is kept
 * deliberately fresh — a stale "active 2 hours ago" next to a device you are holding
 * reads as a bug.
 */
export function useSessionsQuery(scope: SessionScope = 'active') {
  return useQuery<SessionList>({
    queryKey: meKeys.sessionList(scope),
    queryFn: () =>
      apiClient.get<SessionList>(
        `${endpoints.me.security.sessions}${toQuery({ status: scope })}`
      ),
    staleTime: 30_000,
  })
}

/**
 * One session in full, for the details dialog. Only fetched while the dialog is open;
 * the list already carries the same shape, so the row is used as `initialData` and
 * this simply refreshes it.
 */
export function useSessionQuery(id: string | null, initialData?: Session) {
  return useQuery<Session>({
    queryKey: meKeys.session(id ?? ''),
    queryFn: () =>
      apiClient.get<Session>(endpoints.me.security.session(id ?? '')),
    enabled: !!id,
    initialData,
  })
}
