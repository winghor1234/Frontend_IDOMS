import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import type { DashboardSummary, DashboardTasks } from '../model/types'

const ep = endpoints.dashboard

/** ໜ້າຫຼັກ (design `Dash`). */
export const dashboardApi = {
  summary: () => apiClient.get<DashboardSummary>(ep.summary),
  tasks: () => apiClient.get<DashboardTasks>(ep.tasks),
}
