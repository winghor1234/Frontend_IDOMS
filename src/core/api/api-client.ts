import type { RequestOptions } from '@/core/utils/fetcher'
import { fetcher } from '@/core/utils/fetcher'
import { buildApiUrl } from './build-api-url'

export const apiClient = {
  get<T>(path: string, options?: RequestOptions) {
    return fetcher.get<T>(buildApiUrl(path), options)
  },
  /**
   * Fetch a list endpoint and always return an array. The backend returns
   * list results either as a bare array or wrapped in a
   * ``{ items, total, limit, offset }`` pagination envelope; normalize both
   * so callers never have to care which one a given route uses.
   */
  async getList<T>(path: string, options?: RequestOptions): Promise<T[]> {
    const res = await fetcher.get<{ items?: T[] } | T[]>(
      buildApiUrl(path),
      options
    )
    return Array.isArray(res) ? res : (res?.items ?? [])
  },
  post<T>(path: string, body?: unknown, options?: RequestOptions) {
    return fetcher.post<T>(buildApiUrl(path), body, options)
  },
  put<T>(path: string, body?: unknown, options?: RequestOptions) {
    return fetcher.put<T>(buildApiUrl(path), body, options)
  },
  patch<T>(path: string, body?: unknown, options?: RequestOptions) {
    return fetcher.patch<T>(buildApiUrl(path), body, options)
  },
  delete<T>(path: string, options?: RequestOptions) {
    return fetcher.delete<T>(buildApiUrl(path), options)
  },
  postForm<T>(path: string, body: FormData, options?: RequestOptions) {
    return fetcher.postForm<T>(buildApiUrl(path), body, options)
  },
  patchForm<T>(path: string, body: FormData, options?: RequestOptions) {
    return fetcher.patchForm<T>(buildApiUrl(path), body, options)
  },
  putForm<T>(path: string, body: FormData, options?: RequestOptions) {
    return fetcher.putForm<T>(buildApiUrl(path), body, options)
  },
} as const
