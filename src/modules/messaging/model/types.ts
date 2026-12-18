import {
  oneOf,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'

export const CATEGORIES = ['OBLIGATION', 'ASSESSMENT', 'REPORT'] as const
export type Category = (typeof CATEGORIES)[number]
export const CHANNELS = ['SMS', 'EMAIL'] as const
export type Channel = (typeof CHANNELS)[number]
export const EVENTS = ['PAYMENT_DUE', 'LICENSE_EXPIRY'] as const
export type RuleEvent = (typeof EVENTS)[number]
export const AUDIENCES = ['DUE_SOON', 'OVERDUE', 'ALL', 'PICK'] as const
export type Audience = (typeof AUDIENCES)[number]
export const MESSAGE_TABS = [
  'all',
  'sent',
  'pending',
  'failed',
  'scheduled',
  'cancelled',
] as const
export type MessageTab = (typeof MESSAGE_TABS)[number]
export const DATE_FILTERS = ['today', '7', '30', 'next'] as const
export type DateFilter = (typeof DATE_FILTERS)[number]
export const SMS_WINDOWS = ['08-17', '07-19', 'ALL'] as const
export type SmsWindow = (typeof SMS_WINDOWS)[number]

export type MessageStatus =
  | 'SCHEDULED'
  | 'QUEUED'
  | 'SENDING'
  | 'SENT'
  | 'FAILED'
  | 'CANCELLED'

export interface Message {
  id: string
  code: string
  category: Category
  channel: Channel
  source: 'RULE' | 'MANUAL'
  status: MessageStatus
  company_id: string | null
  obligation_id: string | null
  recipient_name: string
  contact_name: string | null
  address: string
  subject: string | null
  body: string
  ref: string | null
  template: { id: string; name: string } | null
  rule: { id: string; event: RuleEvent; offset_days: number } | null
  scheduled_at: string
  sent_at: string | null
  attempts: number
  error_code: string | null
  error: string | null
  created_by: { id: string; name: string } | null
  created_at: string
}

export interface MessageDetail extends Message {
  attempts_log: {
    id: string
    ok: boolean
    error_code: string | null
    error: string | null
    created_at: string
  }[]
}

export interface MessageList {
  items: Message[]
  total: number
  limit: number
  offset: number
  counts: Record<MessageTab, number>
}

export interface MessagingSummary {
  sent: number
  success_rate: number | null
  pending: number
  failed: number
  scheduled: number
  days: { date: string; sent: number; failed: number }[]
  by_category: Record<Category, number>
  by_channel: Record<Channel, { total: number; sent: number; failed: number }>
  upcoming: Message[]
  any: boolean
}

export interface RecipientItem {
  company_id: string
  name: string
  contact_name: string | null
  phone: string | null
  email: string | null
  obligation: {
    id: string
    code: string
    due_date: string
    balance: string
  } | null
}

export interface Template {
  id: string
  code: string | null
  name: string
  category: Category
  subject: string | null
  body: string
  channels: Channel[]
  is_active: boolean
  /** Rules that use it (then it cannot be deleted). */
  rules: number
  updated_at: string
}

export interface TemplateInput {
  name: string
  category: Category
  subject: string
  body: string
  is_active: boolean
}

export interface Rule {
  id: string
  event: RuleEvent
  offset_days: number
  days: number
  direction: 'BEFORE' | 'AFTER'
  channels: Channel[]
  template: { id: string; name: string; is_active: boolean }
  is_active: boolean
}

export interface RuleInput {
  event: RuleEvent
  days: number
  direction: 'BEFORE' | 'AFTER'
  channels: Channel[]
  template_id: string
  is_active: boolean
}

export interface ChannelSettings {
  sms: {
    enabled: boolean
    sender_id: string
    daily_limit: number
    window: SmsWindow
  }
  email: { enabled: boolean; from_name: string }
}

export interface ChannelSettingsView extends ChannelSettings {
  server: {
    sms_provider: string
    sms_configured: boolean
    sms_api_key_set: boolean
    mail_provider: string
    smtp_host: string | null
    smtp_port: number
    smtp_password_set: boolean
    from_email: string | null
  }
}

/** Lao date + time; null = send now. */
export type SendAt = { date: string; time: string } | null

export interface CreateMessageInput {
  category: Category
  audience: Audience
  company_ids: string[]
  channels: Channel[]
  template_id: string | null
  subject: string
  body: string
  send_at: SendAt
}

export interface EditMessageInput {
  subject: string
  body: string
  send_at: SendAt
}

export interface MessageListParams {
  tab?: MessageTab
  q?: string
  category?: Category
  channel?: Channel
  date?: DateFilter
  obligation_id?: string
  limit?: number
  offset?: number
}

// ─── Route search ────────────────────────────────────────────────────────────

export interface HistorySearch {
  tab?: Exclude<MessageTab, 'all'>
  q?: string
  category?: Category
  channel?: Channel
  date?: DateFilter
  page?: number
}

export const parseHistorySearch = (
  s: Record<string, unknown>
): HistorySearch => ({
  tab: oneOf(
    MESSAGE_TABS.filter((t) => t !== 'all'),
    s.tab
  ) as HistorySearch['tab'],
  q: searchText(s.q),
  category: oneOf(CATEGORIES, s.category),
  channel: oneOf(CHANNELS, s.channel),
  date: oneOf(DATE_FILTERS, s.date),
  page: searchPage(s.page),
})

/** `/messaging/new?companies=1,2` — opened from the business list / detail with those businesses picked. */
export interface ComposeSearch {
  companies?: string
}

export function parseComposeSearch(
  raw: Record<string, unknown>
): ComposeSearch {
  const v = raw.companies
  const text = typeof v === 'number' ? String(v) : v
  return {
    companies:
      typeof text === 'string' && /^\d+(,\d+)*$/.test(text) ? text : undefined,
  }
}
