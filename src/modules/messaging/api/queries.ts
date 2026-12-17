import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type {
  Audience,
  ChannelSettings,
  CreateMessageInput,
  EditMessageInput,
  MessageListParams,
  RuleInput,
  TemplateInput,
} from '../model/types'
import { messagingApi } from './client'

const all = moduleKey('messaging')

export const messagingKeys = {
  all,
  summary: [...all, 'summary'] as const,
  list: (p: MessageListParams) => [...all, 'list', p] as const,
  message: (id: string) => [...all, 'message', id] as const,
  recipients: (p: object) => [...all, 'recipients', p] as const,
  templates: [...all, 'templates'] as const,
  template: (id: string) => [...all, 'template', id] as const,
  rules: [...all, 'rules'] as const,
  settings: [...all, 'settings'] as const,
}

export function useMessagingSummary() {
  return useQuery({
    queryKey: messagingKeys.summary,
    queryFn: messagingApi.summary,
    staleTime: 15_000,
  })
}

export function useMessagesQuery(params: MessageListParams, enabled = true) {
  return useQuery({
    queryKey: messagingKeys.list(params),
    queryFn: () => messagingApi.list(params),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    enabled,
  })
}

export function useMessageQuery(id: string) {
  return useQuery({
    queryKey: messagingKeys.message(id),
    queryFn: () => messagingApi.get(id),
  })
}

export function useRecipientsQuery(
  p: { audience: Audience; company_ids?: string[]; q?: string },
  enabled = true
) {
  return useQuery({
    queryKey: messagingKeys.recipients(p),
    queryFn: () => messagingApi.recipients(p),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled,
  })
}

export function useTemplatesQuery() {
  return useQuery({
    queryKey: messagingKeys.templates,
    queryFn: messagingApi.templates,
    staleTime: 30_000,
  })
}

export function useTemplateQuery(id: string | undefined) {
  return useQuery({
    queryKey: messagingKeys.template(id ?? ''),
    queryFn: () => messagingApi.template(id ?? ''),
    enabled: !!id,
  })
}

export function useRulesQuery() {
  return useQuery({
    queryKey: messagingKeys.rules,
    queryFn: messagingApi.rules,
  })
}

export function useChannelSettingsQuery() {
  return useQuery({
    queryKey: messagingKeys.settings,
    queryFn: messagingApi.settings,
  })
}

/** Every write refreshes the whole module (lists, counts, dashboard). */
function useMessagingMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: all }),
  })
}

export const useCreateMessage = () =>
  useMessagingMutation((v: CreateMessageInput) => messagingApi.create(v))
export const useEditMessage = () =>
  useMessagingMutation((v: { id: string; input: EditMessageInput }) =>
    messagingApi.edit(v.id, v.input)
  )
export const useCancelMessage = () =>
  useMessagingMutation((id: string) => messagingApi.cancel(id))
export const useRetryMessages = () =>
  useMessagingMutation((ids: string[]) => messagingApi.retry(ids))
export const useFixRecipient = () =>
  useMessagingMutation(
    (v: { id: string; address: string; saveToCompany: boolean }) =>
      messagingApi.fixRecipient(v.id, v.address, v.saveToCompany)
  )
export const useSaveTemplate = () =>
  useMessagingMutation((v: { id?: string; input: TemplateInput }) =>
    v.id
      ? messagingApi.updateTemplate(v.id, v.input)
      : messagingApi.createTemplate(v.input)
  )
export const useCopyTemplate = () =>
  useMessagingMutation((id: string) => messagingApi.copyTemplate(id))
export const useDeleteTemplate = () =>
  useMessagingMutation((id: string) => messagingApi.deleteTemplate(id))
export const useSaveRule = () =>
  useMessagingMutation((v: { id?: string; input: RuleInput }) =>
    v.id
      ? messagingApi.updateRule(v.id, v.input)
      : messagingApi.createRule(v.input)
  )
export const useToggleRule = () =>
  useMessagingMutation((v: { id: string; active: boolean }) =>
    messagingApi.setRuleActive(v.id, v.active)
  )
export const useDeleteRule = () =>
  useMessagingMutation((id: string) => messagingApi.deleteRule(id))
export const useRunRules = () =>
  useMessagingMutation((obligationId: string) =>
    messagingApi.runRules(obligationId)
  )
export const useSaveChannelSettings = () =>
  useMessagingMutation((v: ChannelSettings) => messagingApi.saveSettings(v))
