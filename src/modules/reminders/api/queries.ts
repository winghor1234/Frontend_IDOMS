import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { ReminderRule } from '../model/types'
import { remindersApi } from './client'

export const remindersKeys = {
  list: (obligationId: string) =>
    [...moduleKey('reminders'), obligationId] as const,
  rules: [...moduleKey('reminders'), 'rules'] as const,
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

export function useReminderSettings() {
  return useQuery({
    queryKey: remindersKeys.rules,
    queryFn: remindersApi.rules,
  })
}

export function useSaveReminderRules() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rules: ReminderRule[]) => remindersApi.saveRules(rules),
    onSuccess: (data) => qc.setQueryData(remindersKeys.rules, data),
  })
}
