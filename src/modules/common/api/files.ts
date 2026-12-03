import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'

export const filesApi = {
  upload: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return apiClient.postForm<{
      id: string
      filename: string | null
      url: string
    }>(endpoints.files.upload, body)
  },
  get: (id: string) =>
    apiClient.get<{ id: string; filename: string | null; url: string }>(
      endpoints.files.detail(id)
    ),
}
