import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type {
  HistoryParams,
  ImportType,
  Job,
  Mapping,
  RowView,
} from '../model/types'
import { importsApi, type RowPatch } from './client'

const all = moduleKey('imports')

export const importKeys = {
  all,
  summary: [...all, 'summary'] as const,
  list: (p: HistoryParams) => [...all, 'list', p] as const,
  job: (id: string) => [...all, 'job', id] as const,
  rows: (id: string, view: RowView, page: number, size: number) =>
    [...all, 'rows', id, view, page, size] as const,
}

export function useImportSummary() {
  return useQuery({ queryKey: importKeys.summary, queryFn: importsApi.summary })
}

export function useImportHistory(p: HistoryParams) {
  return useQuery({
    queryKey: importKeys.list(p),
    queryFn: () => importsApi.list(p),
    placeholderData: keepPreviousData,
  })
}

/** A job; polled while its rows are being written. */
export function useImportJob(id: string) {
  return useQuery({
    queryKey: importKeys.job(id),
    queryFn: () => importsApi.get(id),
    refetchInterval: (q) =>
      q.state.data?.status === 'IMPORTING' ? 1000 : false,
  })
}

export function useImportRows(
  id: string,
  view: RowView,
  page: number,
  size: number,
  enabled = true
) {
  return useQuery({
    queryKey: importKeys.rows(id, view, page, size),
    queryFn: () => importsApi.rows(id, view, size, (page - 1) * size),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Every write answers with the job: store it and refresh the row lists. */
function useJobWrite<A>(fn: (a: A) => Promise<Job>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (job) => {
      qc.setQueryData(importKeys.job(job.id), job)
      void qc.invalidateQueries({ queryKey: [...all, 'rows', job.id] })
      void qc.invalidateQueries({ queryKey: importKeys.summary })
    },
  })
}

export const useUpload = () =>
  useJobWrite((a: { type: ImportType; file: File }) =>
    importsApi.upload(a.type, a.file)
  )
export const useSetMapping = (id: string) =>
  useJobWrite((a: { headerRow: boolean; mapping: Mapping }) =>
    importsApi.setMapping(id, a.headerRow, a.mapping)
  )
export const useRecheck = (id: string) =>
  useJobWrite(() => importsApi.recheck(id))
export const usePatchRow = (id: string) =>
  useJobWrite(
    async (a: { rowNo: number; patch: RowPatch }) =>
      (await importsApi.patchRow(id, a.rowNo, a.patch)).job
  )
export const useAllDuplicates = (id: string) =>
  useJobWrite((action: 'SKIP' | 'UPDATE') => importsApi.duplicates(id, action))
export const useCommit = (id: string) =>
  useJobWrite(() => importsApi.commit(id))
export const useCancel = (id: string) =>
  useJobWrite(() => importsApi.cancel(id))
