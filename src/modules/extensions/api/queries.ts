import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { approvalsKeys } from '@/modules/approvals/api/queries'
import { obligationsKeys } from '@/modules/obligations/api/queries'
import type { ExtensionListParams, ExtensionPayload } from '../model/types'
import { extensionsApi } from './client'

export const extensionsKeys = {
  all: moduleKey('extensions'),
  list: (params: ExtensionListParams) =>
    [...extensionsKeys.all, 'list', params] as const,
  detail: (id: string) => [...extensionsKeys.all, 'detail', id] as const,
  options: (q: string) => [...extensionsKeys.all, 'options', q] as const,
}

export function useExtensions(params: ExtensionListParams) {
  return useQuery({
    queryKey: extensionsKeys.list(params),
    queryFn: () => extensionsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useExtension(id: string) {
  return useQuery({
    queryKey: extensionsKeys.detail(id),
    queryFn: () => extensionsApi.get(id),
    enabled: Boolean(id),
  })
}

/** "ເລືອກພັນທະ": obligations a request can be filed on. */
export function useExtensionOptions(q: string) {
  return useQuery({
    queryKey: extensionsKeys.options(q),
    queryFn: () => extensionsApi.options(q || undefined),
    placeholderData: keepPreviousData,
  })
}

/** Create (draft or sent) / send a draft. Sending moves the obligation, so its lists refresh too. */
export function useExtensionWrite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'create'; body: ExtensionPayload }
        | { kind: 'submit'; id: string }
    ) =>
      v.kind === 'create'
        ? extensionsApi.create(v.body)
        : extensionsApi.submit(v.id),
    onSuccess: (detail) => {
      qc.setQueryData(extensionsKeys.detail(detail.id), detail)
      qc.invalidateQueries({ queryKey: extensionsKeys.all })
      qc.invalidateQueries({ queryKey: obligationsKeys.all })
      qc.invalidateQueries({ queryKey: approvalsKeys.all })
    },
  })
}
