import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'

export interface PlatformAuditLog {
  id: string
  action: string
  entity_type: string
  entity_id: string | null
  user_id: string | null
  created_at: string
}

export function usePlatformAuditLogsQuery(orgId: string | undefined) {
  return useQuery<PlatformAuditLog[]>({
    queryKey: queryKeys.auditLogs(orgId ?? ''),
    queryFn: () => apiClient.get<PlatformAuditLog[]>(endpoints.auditLogs.list),
    enabled: !!orgId,
  })
}
