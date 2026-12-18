import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { ExportsSearch, ReportFilters } from '../model/types'
import { type NewExport, reportsApi } from './client'

const all = moduleKey('reports')

export const reportKeys = {
  all,
  data: (f: ReportFilters) => [...all, 'data', f] as const,
  exports: (p: ExportsSearch) => [...all, 'exports', p] as const,
}

export function useReportData(f: ReportFilters) {
  return useQuery({
    queryKey: reportKeys.data(f),
    queryFn: () => reportsApi.data(f),
    placeholderData: keepPreviousData,
  })
}

export function useReportExports(p: ExportsSearch, size: number) {
  return useQuery({
    queryKey: reportKeys.exports(p),
    queryFn: () =>
      reportsApi.exports({
        q: p.q,
        format: p.format,
        limit: size,
        offset: ((p.page ?? 1) - 1) * size,
      }),
    placeholderData: keepPreviousData,
  })
}

export function useCreateExport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: NewExport) => reportsApi.createExport(body),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: [...all, 'exports'] }),
  })
}
