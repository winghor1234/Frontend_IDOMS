export interface ObligationReminder {
  id: string
  /** Days before the due date (0 = due day, negative = late). */
  offset_days: number
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'APP'
  /** An address, `staff` for the in-app note, or `-` when there was nobody to send to. */
  recipient: string
  status: 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED'
  error: string | null
  sent_at: string | null
  created_at: string
}

export interface ReminderRunResult {
  checked: number
  sent: number
  skipped: number
  failed: number
}

/** Must match backend `RULE_OFFSETS` / `TEMPLATE_CODES` / `RULE_CHANNELS`. */
export const RULE_OFFSETS = [30, 15, 7, -1, -7] as const
export type RuleOffset = (typeof RULE_OFFSETS)[number]
export const TEMPLATE_CODES = [
  'BEFORE_DUE',
  'NEAR_DUE',
  'OVERDUE',
  'SECOND_NOTICE',
] as const
export type TemplateCode = (typeof TEMPLATE_CODES)[number]
export const RULE_CHANNELS = ['SMS', 'EMAIL'] as const
export type RuleChannel = (typeof RULE_CHANNELS)[number]

/** One reminder point of the department (ຕັ້ງຄ່າການເຕືອນ). */
export interface ReminderRule {
  offset_days: RuleOffset
  is_active: boolean
  channels: RuleChannel[]
  template_code: TemplateCode
}

export interface ReminderSettings {
  rules: ReminderRule[]
  /** False = nothing saved yet: the defaults are in use. */
  saved: boolean
  templates: { code: TemplateCode; name: string }[]
  /** Each wording at each point (key = offset), filled with a sample obligation. */
  previews: Record<
    TemplateCode,
    Record<string, { short: string; subject: string }>
  >
}
