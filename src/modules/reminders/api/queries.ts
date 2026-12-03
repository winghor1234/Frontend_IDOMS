import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { remindersApi } from './client'

export const remindersKeys = {
  list: (obligationId: string) =>
    [...moduleKey('reminders'), obligationId] as const,
}

export function useRemindersQuery(obligationId: string) {
  return useQuery({
    queryKey: remindersKeys.list(obligationId),
    queryFn: () => remindersApi.list(obligationId),
    staleTime: 15_000,
  })
}

export function useRunReminders(obligationId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => remindersApi.run(obligationId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: remindersKeys.list(obligationId) }),
  })
}
