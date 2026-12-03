import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { ObligationReminder, ReminderRunResult } from '../model/types'

/** ການແຈ້ງເຕືອນ of one obligation. */
export const remindersApi = {
  list: (obligationId: string) =>
    apiClient.get<{ items: ObligationReminder[] }>(
      `${endpoints.reminders.list}${toQuery({ obligation_id: obligationId })}`
    ),
  run: (obligationId: string) =>
    apiClient.post<ReminderRunResult>(endpoints.reminders.run, {
      obligation_id: obligationId,
    }),
}
