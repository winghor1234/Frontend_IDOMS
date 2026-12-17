import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { CertificateListParams, ReadyListParams } from '../model/types'
import { certificatesApi } from './client'

export const certificatesKeys = {
  all: moduleKey('certificates'),
  list: (params: CertificateListParams) =>
    [...certificatesKeys.all, 'list', params] as const,
  ready: (params: ReadyListParams) =>
    [...certificatesKeys.all, 'ready', params] as const,
  summary: () => [...certificatesKeys.all, 'summary'] as const,
  detail: (id: string) => [...certificatesKeys.all, 'detail', id] as const,
}

export function useCertificatesQuery(
  params: CertificateListParams,
  enabled = true
) {
  return useQuery({
    queryKey: certificatesKeys.list(params),
    queryFn: () => certificatesApi.list(params),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    enabled,
  })
}

export function useCertificatesReadyQuery(
  params: ReadyListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: certificatesKeys.ready(params),
    queryFn: () => certificatesApi.ready(params),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    enabled,
  })
}

export function useCertificateSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: certificatesKeys.summary(),
    queryFn: () => certificatesApi.summary(),
    staleTime: 10_000,
    enabled,
  })
}

export function useCertificateQuery(id: string) {
  return useQuery({
    queryKey: certificatesKeys.detail(id),
    queryFn: () => certificatesApi.get(id),
  })
}

/** Issue / revoke — each touches the certificate lists AND the obligation. */
export function useCertificateAction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'issue'; obligationId: string }
        | { kind: 'revoke'; id: string; reason: string }
    ) =>
      v.kind === 'issue'
        ? certificatesApi.issue(v.obligationId)
        : certificatesApi.revoke(v.id, v.reason),
    onSuccess: (c) => {
      qc.setQueryData(certificatesKeys.detail(c.id), c)
      qc.invalidateQueries({ queryKey: certificatesKeys.all })
      qc.invalidateQueries({ queryKey: moduleKey('obligations') })
    },
  })
}
