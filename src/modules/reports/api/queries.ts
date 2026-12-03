import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { CollectionParams } from '../model/types'
import { reportsApi } from './client'

export const reportsKeys = {
  all: moduleKey('reports'),
  collection: (p: CollectionParams) =>
    [...reportsKeys.all, 'collection', p] as const,
  detail: (p: CollectionParams & { key: string }) =>
    [...reportsKeys.all, 'detail', p] as const,
}

export function useCollectionReportQuery(params: CollectionParams) {
  return useQuery({
    queryKey: reportsKeys.collection(params),
    queryFn: () => reportsApi.collection(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useCollectionDetailQuery(
  params: CollectionParams & { key: string },
  enabled = true
) {
  return useQuery({
    queryKey: reportsKeys.detail(params),
    queryFn: () => reportsApi.detail(params),
    staleTime: 30_000,
    enabled,
  })
}
