import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'

export interface PlatformNotification {
  id: string
  type: string
  title: string
  body: string | null
  /** A portal-relative path the row opens (see `notificationHref`), or null. */
  link: string | null
  read_at: string | null
  created_at: string
}

export function useNotificationsQuery(userId: string | undefined) {
  return useQuery<PlatformNotification[]>({
    queryKey: queryKeys.notifications(userId ?? ''),
    queryFn: () =>
      apiClient.get<PlatformNotification[]>(endpoints.notifications.list),
    enabled: !!userId,
  })
}

export function useMarkAllNotificationsReadMutation(
  userId: string | undefined
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.post(endpoints.notifications.markAllRead),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications(userId ?? ''),
      }),
  })
}

export function useMarkNotificationReadMutation(userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post(endpoints.notifications.markRead(id)),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications(userId ?? ''),
      }),
  })
}
