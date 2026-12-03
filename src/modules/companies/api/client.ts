import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type {
  Company,
  DuplicateHit,
  PrimaryContactPayload,
  UpdateCompanyPayload,
} from '../model/types'

export const companiesApi = {
  duplicates: (params: { name?: string; tin?: string }) =>
    apiClient.get<{ items: DuplicateHit[] }>(
      `${endpoints.companies.duplicates}${toQuery(params)}`
    ),
  update: (id: string, body: UpdateCompanyPayload) =>
    apiClient.patch<Company>(endpoints.companies.detail(id), body),
  setPrimaryContact: (id: string, body: PrimaryContactPayload) =>
    apiClient.put<Company>(endpoints.companies.primaryContact(id), body),
}
