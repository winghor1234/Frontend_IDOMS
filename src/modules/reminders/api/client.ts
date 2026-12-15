import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type {
  ObligationReminder,
  ReminderRule,
  ReminderRunResult,
  ReminderSettings,
} from '../model/types'

/** ການແຈ້ງເຕືອນ of one obligation, and the department's reminder points. */
export const remindersApi = {
  list: (obligationId: string) =>
    apiClient.get<{ items: ObligationReminder[] }>(
      `${endpoints.reminders.list}${toQuery({ obligation_id: obligationId })}`
    ),
  run: (obligationId: string) =>
    apiClient.post<ReminderRunResult>(endpoints.reminders.run, {
      obligation_id: obligationId,
    }),
  rules: () => apiClient.get<ReminderSettings>(endpoints.reminders.rules),
  saveRules: (rules: ReminderRule[]) =>
    apiClient.put<ReminderSettings>(endpoints.reminders.rules, { rules }),
}
