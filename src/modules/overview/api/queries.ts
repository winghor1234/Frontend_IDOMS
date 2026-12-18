import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { complaintsApi } from '@/modules/complaints/api/client'
import { complaintsKeys } from '@/modules/complaints/api/queries'
import { dashboardApi } from './client'

export const dashboardKeys = {
  all: moduleKey('dashboard'),
  summary: () => [...dashboardKeys.all, 'summary'] as const,
  tasks: () => [...dashboardKeys.all, 'tasks'] as const,
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: dashboardApi.summary,
  })
}

export function useDashboardTasks() {
  return useQuery({
    queryKey: dashboardKeys.tasks(),
    queryFn: dashboardApi.tasks,
  })
}

/** "ຮັບວຽກ": assign an unassigned complaint to yourself. */
export function useClaimComplaint(userId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (complaintId: string) =>
      complaintsApi.assign([complaintId], userId ?? '', null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: dashboardKeys.all })
      qc.invalidateQueries({ queryKey: complaintsKeys.all })
    },
  })
}
