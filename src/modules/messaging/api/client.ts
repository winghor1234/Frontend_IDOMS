import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type {
  Audience,
  Channel,
  ChannelSettings,
  ChannelSettingsView,
  CreateMessageInput,
  EditMessageInput,
  MessageDetail,
  MessageList,
  MessageListParams,
  MessagingSummary,
  RecipientItem,
  Rule,
  RuleInput,
  Template,
  TemplateInput,
} from '../model/types'

const ep = endpoints.messaging

/** ການແຈ້ງເຕືອນ — send log, manual sends, templates, reminder rules, channel settings. */
export const messagingApi = {
  summary: () => apiClient.get<MessagingSummary>(ep.summary),
  list: (params: MessageListParams) =>
    apiClient.get<MessageList>(`${ep.messages}${toQuery({ ...params })}`),
  exportXlsx: (params: Omit<MessageListParams, 'limit' | 'offset'>) =>
    downloadFile(`${ep.export}${toQuery({ ...params })}`, 'notifications.xlsx'),
  get: (id: string) => apiClient.get<MessageDetail>(ep.message(id)),
  create: (input: CreateMessageInput) =>
    apiClient.post<{ created: number; scheduled_at: string | null }>(
      ep.messages,
      input
    ),
  edit: (id: string, input: EditMessageInput) =>
    apiClient.patch<MessageDetail>(ep.message(id), input),
  cancel: (id: string) => apiClient.post<MessageDetail>(ep.cancel(id)),
  retry: (ids: string[]) =>
    apiClient.post<{ queued: number }>(ep.retry, { ids }),
  fixRecipient: (id: string, address: string, saveToCompany: boolean) =>
    apiClient.post<MessageDetail>(ep.recipient(id), {
      address,
      save_to_company: saveToCompany,
    }),
  recipients: (p: { audience: Audience; company_ids?: string[]; q?: string }) =>
    apiClient.get<{ total: number; items: RecipientItem[] }>(
      `${ep.recipients}${toQuery({
        audience: p.audience,
        company_ids: p.company_ids?.length
          ? p.company_ids.join(',')
          : undefined,
        q: p.q,
      })}`
    ),

  templates: () => apiClient.get<{ items: Template[] }>(ep.templates),
  template: (id: string) => apiClient.get<Template>(ep.template(id)),
  createTemplate: (input: TemplateInput) =>
    apiClient.post<Template>(ep.templates, input),
  updateTemplate: (id: string, input: TemplateInput) =>
    apiClient.put<Template>(ep.template(id), input),
  copyTemplate: (id: string) => apiClient.post<Template>(ep.templateCopy(id)),
  deleteTemplate: (id: string) => apiClient.delete<void>(ep.template(id)),
  testTemplate: (input: { channel: Channel; subject: string; body: string }) =>
    apiClient.post<{ to: string }>(ep.templateTest, input),

  rules: () => apiClient.get<{ items: Rule[] }>(ep.rules),
  createRule: (input: RuleInput) => apiClient.post<Rule>(ep.rules, input),
  updateRule: (id: string, input: RuleInput) =>
    apiClient.put<Rule>(ep.rule(id), input),
  setRuleActive: (id: string, isActive: boolean) =>
    apiClient.patch<Rule>(ep.rule(id), { is_active: isActive }),
  deleteRule: (id: string) => apiClient.delete<void>(ep.rule(id)),
  runRules: (obligationId: string) =>
    apiClient.post<{ checked: number; created: number }>(ep.rulesRun, {
      obligation_id: obligationId,
    }),

  settings: () => apiClient.get<ChannelSettingsView>(ep.settings),
  saveSettings: (input: ChannelSettings) =>
    apiClient.put<ChannelSettingsView>(ep.settings, input),
  testChannel: (channel: Channel, to: string) =>
    apiClient.post<{ ok: true }>(ep.settingsTest, { channel, to }),
}
